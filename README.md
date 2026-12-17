# Lumora AI — Intelligent Hybrid Chatbot

A full-stack conversational AI assistant combining deterministic NLP preprocessing and typo-tolerant knowledge matching with optional Google Gemini responses, browser speech I/O, rate limiting, and optional Firebase Firestore analytics.

---

## Preview & Live Demo

- **Live Demo:** `[Live Demo Link — Add Deployed URL Here]`
- **Screenshots:**
  - `![Lumora AI Welcome Studio](docs/screenshots/welcome-screen.png)` *(placeholder — replace with captured screenshot)*
  - `![Lumora AI Chat & Suggestions](docs/screenshots/chat-conversation.png)` *(placeholder — replace with captured screenshot)*
  - `![Lumora AI Stats Dashboard](docs/screenshots/stats-dashboard.png)` *(placeholder — replace with captured screenshot)*

---

## Features

- **Deterministic NLP Chat Engine:** Answers greetings and questions across Artificial Intelligence, Programming, Technology, and General Knowledge out of the box—even with zero external API keys.
- **Levenshtein Typo Tolerance:** Automatically corrects misspellings on words with 4+ letters (edit distance `<= 2`, e.g. `"machin lerning"` -> Machine Learning) while keeping exact keyword matches higher-scoring than fuzzy matches.
- **"Did You Mean" Suggestions:** When confidence falls below the threshold (`40`), surfaces the top 3 closest sample questions as clickable chips beneath the reply.
- **Voice Input & Output:** Supports hands-free dictation via the browser Web Speech API (`SpeechRecognition`) and read-aloud playback with a stop toggle via `window.speechSynthesis` (automatically hidden on unsupported browsers).
- **Per-Message Feedback:** One-vote-per-reply thumbs up/down rating under every assistant response.
- **Optional Firestore Logging & `/stats` View:** Logs anonymous chat sessions, reply votes, and unanswered questions to Firebase Firestore without storing any PII, paired with a `/stats` analytics view. If Firebase is unconfigured or unreachable, database writes are safely skipped with a console warning.
- **In-Memory Rate Limiting:** Protects `POST /api/chat` at 20 requests per minute per IP using a sliding-window limiter with `Retry-After` headers and friendly `429` feedback in the UI.
- **Resilient Hybrid Fallback:** Flows cleanly from local NLP knowledge matching -> optional server-side Google Gemini API -> friendly local fallback.

---

## How It Works

Every incoming message follows a 3-tier pipeline (`NLP Preprocessing & Matching -> Optional Gemini API -> Friendly Local Fallback`):

1. **Lowercase Conversion:** Converts raw input to lowercase (`"What IS Machine Learning?!"` -> `"what is machine learning?!"`) so casing never breaks matching.
2. **Punctuation Removal & Whitespace Normalization:** Strips punctuation (`[^\w\s]`) and collapses extra spaces so trailing question marks or commas do not pollute tokens.
3. **Tokenization:** Splits the cleaned string on spaces into discrete word tokens.
4. **Stop-Word Removal:** Filters filler words (`what`, `is`, `the`, `tell`, `me`, `explain`, etc.) defined in `STOP_WORDS` so scoring focuses on high-signal domain terms.
5. **Plural Stemming:** Applies lightweight suffix normalization (`-ies` -> `-y`, trailing `-s`) so `"algorithms"` matches `"algorithm"` and `"libraries"` matches `"library"`.
6. **Exact + Levenshtein Fuzzy Matching:** Evaluates exact normalized sample questions, multi-word phrases, exact keywords, and Levenshtein edit distance (`<= 2` for 4+ character words; exact-only for shorter words). Exact matches receive higher weights than fuzzy matches.
7. **Confidence Scoring (`CONFIDENCE_THRESHOLD = 40`):** Selects the highest-scoring knowledge base entry. Matches scoring `>= 40` return immediately with zero network latency.
8. **"Did You Mean" + Gemini Fallback:** If best score `< 40`, the engine computes the top 3 closest sample questions and queries the Google Gemini API (`@google/genai`) server-side with recent conversation context.
9. **Local Fallback:** If `GEMINI_API_KEY` is missing, timed out, or unavailable, Lumora returns a structured offline fallback guide alongside the "Did you mean" chips.

```mermaid
flowchart TD
    A[User Message] --> B[Rate Limiter: 20 req/min per IP]
    B -->|Exceeded| C[HTTP 429 Friendly Warning]
    B -->|Allowed| D[NLP Preprocessing: lowercase, strip punctuation, tokenize, stop-words, stem]
    D --> E[Score Knowledge Base: exact + Levenshtein fuzzy matching]
    E -->|Score >= 40| F[Return Predefined Answer]
    E -->|Score < 40| G[Compute Top 3 'Did You Mean' Suggestions]
    G --> H{GEMINI_API_KEY configured & reachable?}
    H -->|Yes| I[Return Gemini AI Reply + Suggestions]
    H -->|No / Timeout| J[Return Local Fallback + Suggestions]
    F --> K[Optional Firestore logChatInteraction]
    I --> K
    J --> K
    I --> L[Increment unanswered_questions]
    J --> L
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Backend:** Node.js, Express 4, `@google/genai` SDK
- **Voice APIs:** Browser Web Speech API (`SpeechRecognition` & `window.speechSynthesis`)
- **Database (Optional):** Firebase Firestore (Web SDK v13)
- **Testing & Quality:** `node:test`, `node:assert/strict`, `tsx`, ESLint + `@firebase/eslint-plugin-security-rules`

---

## Project Structure

```text
.
├── server.ts                         # Express API server (/api/chat, /api/health), rate limiter, Gemini integration, Vite/SPA serving
├── firestore.rules                   # Hardened Firestore security rules validating schemas, key allowlists, and monotonic counters
├── firebase-blueprint.json           # JSON schema definitions for Firestore collections
├── .env.example                      # Template for optional GEMINI_API_KEY and VITE_FIREBASE_* variables
├── package.json                      # Scripts and dependencies
├── src/
│   ├── App.tsx                       # Main SPA shell, session history, /stats routing, 429 error display, and optional DB triggers
│   ├── index.css                     # Tailwind CSS v4 theme tokens, frosted studio glass surfaces, and animations
│   ├── types/
│   │   └── chat.ts                   # Shared TypeScript interfaces for messages, NLP analysis, feedback votes, and API payloads
│   ├── hooks/
│   │   └── useSpeechRecognition.ts   # Custom hook wrapping browser SpeechRecognition for voice-to-text input
│   ├── lib/
│   │   ├── knowledgeBase.ts          # Predefined Q&A entries across Greetings, AI, Programming, Technology, and General Knowledge
│   │   ├── nlp.ts                    # Text preprocessing, stop-word filtering, Levenshtein fuzzy matching, and Did-You-Mean ranking
│   │   ├── nlp.test.ts               # Unit tests for preprocessing, exact/fuzzy scoring, fallbacks, and suggestions
│   │   ├── rateLimit.ts              # Pure in-memory sliding-window IP rate limiter
│   │   ├── rateLimit.test.ts         # Unit tests verifying the 20 req/min limit and window reset
│   │   ├── speech.ts                 # Transcript formatting helpers for voice dictation
│   │   ├── speech.test.ts            # Unit tests for speech transcript formatting
│   │   └── db.ts                     # Optional Firebase Firestore wrapper (logging, feedback, unanswered questions, stats queries)
│   └── components/
│       ├── AmbientBackdrop.tsx       # Floating 3D crystalline canvas and ambient studio backdrop
│       ├── ChatInput.tsx             # Auto-resizing message composer with voice-to-text microphone controls
│       ├── ChatMessageBubble.tsx     # Frosted message bubbles with copy, TTS Listen/Stop toggle, thumbs up/down, and suggestion chips
│       ├── Header.tsx                # Sticky frosted navigation bar with topic shortcuts, Stats link, and primary CTA
│       ├── LumoraLogo.tsx            # Vector brand emblem
│       ├── StatsView.tsx             # /stats analytics view showing totals, feedback counts, and top 10 unanswered questions
│       ├── TypingIndicator.tsx       # Animated thinking wave indicator
│       └── WelcomeScreen.tsx         # Cinematic landing screen with suggested starter prompts
```

---

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables (Optional)

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

All external services are **optional**—Lumora works immediately without any keys configured:

- **Gemini AI (optional):** Set `GEMINI_API_KEY="your_api_key"` in `.env` to enable generative answers on unmatched questions.
- **Firebase Firestore (optional):** Populate `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, and optionally `VITE_FIREBASE_DATABASE_ID` in `.env` to persist logs, feedback, and `/stats` metrics. If omitted, database writes are skipped silently with a console warning.

### 3. Run Development Server

```bash
npm run dev
```

Open `http://localhost:3000` (and `http://localhost:3000/stats` for the analytics view).

### 4. Run Unit Tests & Type Checking

```bash
npx --yes tsx --test src/lib/nlp.test.ts src/lib/speech.test.ts src/lib/rateLimit.test.ts
npm run lint
npm run build
```

---

## Adding New Q&A Entries (`src/lib/knowledgeBase.ts`)

Add a new `KnowledgeEntry` object to the `KNOWLEDGE_BASE` array in `src/lib/knowledgeBase.ts`. Include clear `phrases`, single-word `keywords` (for exact + fuzzy matching), and natural `sampleQuestions` (used both for exact matching and `"Did you mean"` suggestions):

```ts
{
  id: 'prog-docker',
  category: 'Programming',
  title: 'Docker & Containers',
  sampleQuestions: [
    'What is Docker?',
    'How do containers work?',
  ],
  phrases: ['what is docker', 'docker container', 'containerization'],
  keywords: ['docker', 'container', 'containers', 'image', 'dockerfile'],
  minKeywordMatches: 1,
  answer:
    '**Docker** packages an application and its dependencies into lightweight, portable **containers** so software runs consistently across laptops, servers, and cloud environments.',
}
```

---

## Firestore Database Schema

All data stored is strictly anonymous (no emails, IP addresses, or personal identifiers).

### 1. `chat_logs`
Stores each answered turn for usage analytics.

| Field | Type | Description |
| :--- | :--- | :--- |
| `sessionId` | `string` | Anonymous per-browser-session ID (`sess_...`) |
| `question` | `string` | User prompt (up to 2,000 chars) |
| `answer` | `string` | Chatbot response (up to 8,000 chars) |
| `source` | `string` | `'knowledge_base' \| 'gemini' \| 'fallback'` |
| `timestamp` | `string` | ISO-8601 UTC timestamp |

### 2. `feedback`
Stores one immutable rating per assistant message (document ID matches `messageId`).

| Field | Type | Description |
| :--- | :--- | :--- |
| `messageId` | `string` | Client message identifier |
| `question` | `string` | Prompt associated with the reply |
| `answer` | `string` | Assistant reply text |
| `vote` | `string` | `'up' \| 'down'` |
| `timestamp` | `string` | ISO-8601 UTC timestamp |

### 3. `unanswered_questions`
Aggregates prompts that fell below the local knowledge base threshold so maintainers can prioritize new Q&A entries.

| Field | Type | Description |
| :--- | :--- | :--- |
| `question` | `string` | Prompt text (immutable once created) |
| `count` | `number` | Monotonically incremented ask count |
| `lastAsked` | `string` | ISO-8601 timestamp of most recent occurrence |

---

## Limitations & Future Improvements

- **Semantic Search & Embeddings:** Keyword and Levenshtein matching handle direct terms and typos well, but phrased paraphrases with completely different vocabulary could be matched far more accurately using dense vector embeddings and cosine similarity.
- **Multilingual Support:** The stop-word dictionary, plural stemmer, and knowledge base are currently English-only; adding locale-aware tokenizers and translated entries would enable multi-language support.
- **User Accounts & Saved Threads:** Conversations currently persist in `sessionStorage` with anonymous analytics; adding Firebase Authentication would allow authenticated users to sync chat history across devices and manage saved workspaces.

---

## What I Learned About Chatbots and NLP

Building Lumora AI highlighted why production chatbots benefit from combining deterministic rules with generative models rather than relying solely on one approach. Basic preprocessing steps—lowercasing, punctuation stripping, stop-word filtering, and lightweight stemming—dramatically reduce noise before scoring, while bounding Levenshtein fuzzy matching to words of 4+ letters prevents short-word false positives (such as 4-letter everyday words accidentally matching 4-letter technical acronyms). Adding a confidence threshold with `"Did you mean"` recovery chips turns low-confidence misses into guided conversations, and tracking unanswered queries creates a practical feedback loop to continuously expand the knowledge base.
