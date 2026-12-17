import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  buildUnmatchedAnalysis,
  getDidYouMeanSuggestions,
  getFallbackResponse,
  matchPredefinedResponse,
} from './src/lib/nlp';
import { createRateLimiter } from './src/lib/rateLimit';
import type { ChatApiRequest, ChatApiResponse } from './src/types/chat';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

const SYSTEM_INSTRUCTION =
  'You are Lumora AI, a friendly, concise, and helpful educational chatbot. ' +
  'Explain concepts clearly for students and developers using short paragraphs or bullet points. ' +
  'Keep responses accurate, approachable, and well-structured.';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  const chatRateLimiter = createRateLimiter({
    maxRequests: 20,
    windowMs: 60_000,
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      geminiConfigured: Boolean(getConfiguredApiKey()),
    });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rateStatus = chatRateLimiter.check(clientIp);
    if (!rateStatus.allowed) {
      res.setHeader('Retry-After', String(rateStatus.retryAfterSeconds));
      res.status(429).json({
        error: `You've sent quite a few messages in a row. Please wait ${rateStatus.retryAfterSeconds} seconds and try again.`,
        retryAfterSeconds: rateStatus.retryAfterSeconds,
      });
      return;
    }

    const body = req.body as Partial<ChatApiRequest> | undefined;
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (!message) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    // Step 1: Check predefined NLP text & fuzzy keyword matching first
    const predefinedMatch = matchPredefinedResponse(message);
    if (predefinedMatch) {
      const payload: ChatApiResponse = {
        reply: predefinedMatch.answer,
        source: 'predefined',
        category: predefinedMatch.category,
        nlpAnalysis: predefinedMatch.analysis,
      };
      res.json(payload);
      return;
    }

    // Below confidence threshold -> compute top 3 "Did you mean" suggestions
    const suggestions = getDidYouMeanSuggestions(message, 3);
    const unmatchedAnalysis = buildUnmatchedAnalysis(message);
    const apiKey = getConfiguredApiKey();

    // Step 2: Attempt optional Gemini API call
    if (!apiKey) {
      const payload: ChatApiResponse = {
        reply: getFallbackResponse(message),
        source: 'fallback',
        nlpAnalysis: unmatchedAnalysis,
        suggestions,
        apiUnavailable: true,
        apiNotice:
          'Gemini AI is not configured on the server; returned standard fallback response.',
      };
      res.json(payload);
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const rawHistory = Array.isArray(body?.history) ? body.history : [];
      const recentHistory = rawHistory
        .filter(
          (item) =>
            item &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.content === 'string' &&
            item.content.trim().length > 0
        )
        .slice(-8);

      const promptInput =
        recentHistory.length > 0
          ? `Conversation so far:\n${recentHistory
              .map(
                (item) =>
                  `${item.role === 'user' ? 'User' : 'Lumora AI'}: ${item.content}`
              )
              .join('\n')}\n\nUser: ${message}`
          : message;

      const GEMINI_TIMEOUT_MS = 8000;
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

      let interaction;
      try {
        interaction = await Promise.race([
          ai.interactions.create(
            {
              model: 'gemini-4-hydrogen',
              input: promptInput,
              system_instruction: SYSTEM_INSTRUCTION,
              generation_config: {
                thinking_level: 'low',
              },
              store: false,
            },
            {
              signal: controller.signal,
            }
          ),
          new Promise<never>((_resolve, reject) => {
            setTimeout(() => {
              reject(new Error('Gemini API request timed out'));
            }, GEMINI_TIMEOUT_MS);
          }),
        ]);
      } finally {
        clearTimeout(timeoutHandle);
      }

      const replyText = interaction.output_text?.trim();
      if (!replyText) {
        const payload: ChatApiResponse = {
          reply: getFallbackResponse(message),
          source: 'fallback',
          nlpAnalysis: unmatchedAnalysis,
          suggestions,
          apiUnavailable: true,
          apiNotice:
            'Gemini AI returned an empty response; showing standard fallback response.',
        };
        res.json(payload);
        return;
      }

      const payload: ChatApiResponse = {
        reply: replyText,
        source: 'gemini',
        nlpAnalysis: unmatchedAnalysis,
        suggestions,
      };
      res.json(payload);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Unexpected upstream API error';
      console.error('Gemini API request failed:', errorMessage);

      const payload: ChatApiResponse = {
        reply: getFallbackResponse(message),
        source: 'fallback',
        nlpAnalysis: unmatchedAnalysis,
        suggestions,
        apiUnavailable: true,
        apiNotice:
          'Gemini AI could not be reached right now; showing standard fallback response.',
      };
      res.json(payload);
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lumora AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
