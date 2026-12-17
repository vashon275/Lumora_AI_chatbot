import { KNOWLEDGE_BASE, type KnowledgeEntry } from './knowledgeBase.js';
import type { KnowledgeCategory, NlpAnalysis } from '../types/chat';

/**
 * Common English stop words removed during NLP preprocessing so keyword
 * matching focuses on meaningful terms rather than filler words.
 */
export const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'is',
  'are',
  'am',
  'was',
  'were',
  'be',
  'being',
  'been',
  'do',
  'does',
  'did',
  'can',
  'could',
  'would',
  'should',
  'will',
  'shall',
  'may',
  'might',
  'what',
  'which',
  'who',
  'whom',
  'whose',
  'when',
  'where',
  'why',
  'how',
  'please',
  'tell',
  'me',
  'about',
  'explain',
  'define',
  'give',
  'describe',
  'in',
  'on',
  'at',
  'to',
  'for',
  'of',
  'with',
  'by',
  'from',
  'and',
  'or',
  'it',
  'its',
  'this',
  'that',
  'you',
  'your',
  'my',
  'i',
  'we',
  'us',
  'there',
  'some',
  'any',
  'exist',
]);

export const CONFIDENCE_THRESHOLD = 40;

export interface PreprocessedText {
  original: string;
  normalized: string;
  tokens: string[];
  filteredTokens: string[];
}

export interface PredefinedMatchResult {
  entry: KnowledgeEntry;
  answer: string;
  category: KnowledgeCategory;
  analysis: NlpAnalysis;
}

/**
 * Computes the Levenshtein edit distance between two strings.
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        curr[j - 1] + 1, // insertion
        prev[j] + 1, // deletion
        prev[j - 1] + cost // substitution
      );
    }
    for (let j = 0; j <= b.length; j += 1) {
      prev[j] = curr[j];
    }
  }

  return prev[b.length];
}

/**
 * Normalizes raw text:
 * 1. Lowercase conversion
 * 2. Punctuation removal
 * 3. Whitespace collapsing
 */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Simple suffix normalization (basic stemming) for common plurals.
 */
function stemToken(token: string): string {
  if (token.length > 4 && token.endsWith('ies')) {
    return token.slice(0, -3) + 'y';
  }
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) {
    return token.slice(0, -1);
  }
  return token;
}

/**
 * Runs basic NLP preprocessing on a user message.
 */
export function preprocessText(input: string): PreprocessedText {
  const normalized = normalizeText(input);
  const tokens = normalized ? normalized.split(' ') : [];
  const filteredTokens = tokens.filter((token) => !STOP_WORDS.has(token));

  return {
    original: input,
    normalized,
    tokens,
    filteredTokens,
  };
}

/**
 * Checks whether a phrase appears on word boundaries inside a normalized string.
 */
function containsPhrase(normalizedText: string, phrase: string): boolean {
  const cleanPhrase = normalizeText(phrase);
  if (!cleanPhrase) return false;
  return ` ${normalizedText} `.includes(` ${cleanPhrase} `);
}

/**
 * Evaluates fuzzy keyword distance under Lumora's typo tolerance rule:
 * - Words of 4+ letters match a keyword of 4+ letters if Levenshtein distance <= 2.
 * - Shorter words (< 4 letters) must match exactly.
 */
export function matchFuzzyKeyword(
  token: string,
  keyword: string
): { matched: boolean; exact: boolean; distance: number } {
  const cleanToken = normalizeText(token);
  const cleanKeyword = normalizeText(keyword);
  const stemmedToken = stemToken(cleanToken);
  const stemmedKeyword = stemToken(cleanKeyword);

  if (!cleanToken || !cleanKeyword) {
    return { matched: false, exact: false, distance: Infinity };
  }

  if (cleanToken === cleanKeyword || stemmedToken === stemmedKeyword) {
    return { matched: true, exact: true, distance: 0 };
  }

  if (cleanToken.length < 4 || cleanKeyword.length < 4) {
    return { matched: false, exact: false, distance: Infinity };
  }

  const distRaw = levenshteinDistance(cleanToken, cleanKeyword);
  const distStem = levenshteinDistance(stemmedToken, stemmedKeyword);
  const bestDistance = Math.min(distRaw, distStem);

  if (bestDistance <= 2) {
    return { matched: true, exact: false, distance: bestDistance };
  }

  return { matched: false, exact: false, distance: bestDistance };
}

interface ScoredEntry {
  entry: KnowledgeEntry;
  score: number;
  matchedKeywords: string[];
  fuzzyMatches: string[];
}

function scoreEntry(
  entry: KnowledgeEntry,
  preprocessed: PreprocessedText
): ScoredEntry {
  const tokenSet = new Set(preprocessed.tokens);
  const stemmedFilteredSet = new Set(
    preprocessed.filteredTokens.map((t) => stemToken(t))
  );

  let score = 0;
  const matchedKeywords: string[] = [];
  const fuzzyMatches: string[] = [];

  // 1. Exact normalized match against any sample question
  for (const sample of entry.sampleQuestions) {
    if (normalizeText(sample) === preprocessed.normalized) {
      score = Math.max(score, 100);
      matchedKeywords.push(sample);
    }
  }

  // 2. Exact phrase match (handles greetings & multi-word concepts)
  for (const phrase of entry.phrases) {
    if (containsPhrase(preprocessed.normalized, phrase)) {
      const wordCount = phrase.split(' ').length;
      const phraseScore = wordCount > 1 ? 60 + wordCount * 10 : 45;
      if (
        entry.category === 'Greetings' &&
        wordCount === 1 &&
        preprocessed.filteredTokens.length > 4
      ) {
        continue;
      }
      score = Math.max(score, phraseScore);
      matchedKeywords.push(phrase);
    }
  }

  // 3. Exact & fuzzy keyword matching on tokens
  let exactMatches = 0;
  let fuzzyCount = 0;
  let fuzzyPoints = 0;

  // For greetings, allow checking all tokens (since some greeting words can be short)
  const candidateTokens =
    entry.category === 'Greetings'
      ? preprocessed.tokens
      : preprocessed.filteredTokens;

  for (const kw of entry.keywords) {
    const cleanKw = normalizeText(kw);
    const stemmedKw = stemToken(cleanKw);

    if (tokenSet.has(cleanKw) || stemmedFilteredSet.has(stemmedKw)) {
      exactMatches += 1;
      matchedKeywords.push(kw);
      continue;
    }

    // Try fuzzy match across candidate tokens (4+ letters, distance <= 2)
    let bestFuzzyDist = Infinity;
    let bestFuzzyToken = '';
    for (const token of candidateTokens) {
      const res = matchFuzzyKeyword(token, cleanKw);
      if (res.matched && !res.exact && res.distance < bestFuzzyDist) {
        bestFuzzyDist = res.distance;
        bestFuzzyToken = token;
      }
    }

    if (bestFuzzyDist <= 2) {
      fuzzyCount += 1;
      const isShortMaxDist = cleanKw.length <= 4 && bestFuzzyDist === 2;
      fuzzyPoints += bestFuzzyDist === 1 ? 10 : isShortMaxDist ? 3 : 8;
      matchedKeywords.push(kw);
      fuzzyMatches.push(`${bestFuzzyToken}→${kw}`);
    }
  }

  const totalMatches = exactMatches + fuzzyCount;
  const requiredMatches = entry.minKeywordMatches ?? 1;

  if (totalMatches >= requiredMatches) {
    // Exact matches always outscore fuzzy-only matches
    const baseScore = exactMatches >= requiredMatches ? 30 : 25;
    const exactPoints = exactMatches * 15;
    const combinedScore =
      exactMatches === 0 && requiredMatches === 1
        ? 33 + fuzzyPoints
        : baseScore + exactPoints + fuzzyPoints;
    score = Math.max(score, combinedScore);
  }

  return {
    entry,
    score,
    matchedKeywords: Array.from(new Set(matchedKeywords)),
    fuzzyMatches: Array.from(new Set(fuzzyMatches)),
  };
}

/**
 * Matches preprocessed user input against the predefined knowledge base
 * using exact phrases, exact keywords, and Levenshtein fuzzy matching.
 * Returns null if best score is below CONFIDENCE_THRESHOLD.
 */
export function matchPredefinedResponse(input: string): PredefinedMatchResult | null {
  const preprocessed = preprocessText(input);
  if (!preprocessed.normalized) {
    return null;
  }

  let best: ScoredEntry | null = null;

  for (const entry of KNOWLEDGE_BASE) {
    const candidate = scoreEntry(entry, preprocessed);
    if (!best || candidate.score > best.score) {
      best = candidate;
    }
  }

  if (!best || best.score < CONFIDENCE_THRESHOLD) {
    return null;
  }

  return {
    entry: best.entry,
    answer: best.entry.answer,
    category: best.entry.category,
    analysis: {
      original: preprocessed.original,
      normalized: preprocessed.normalized,
      tokens: preprocessed.tokens,
      filteredTokens: preprocessed.filteredTokens,
      matchedKeywords: best.matchedKeywords,
      fuzzyMatches: best.fuzzyMatches,
      matchedCategory: best.entry.category,
      matchedEntryId: best.entry.id,
      confidence: Math.min(1, Number((best.score / 100).toFixed(2))),
    },
  };
}

/**
 * Returns the top N closest sample questions when the main match score falls
 * below the confidence threshold ("Did you mean" suggestions).
 */
export function getDidYouMeanSuggestions(
  input: string,
  limit = 3
): string[] {
  const preprocessed = preprocessText(input);
  if (!preprocessed.normalized) {
    return [];
  }

  const scored: Array<{ question: string; similarity: number }> = [];

  for (const entry of KNOWLEDGE_BASE) {
    // Prefer informative topic questions over short conversational greetings
    if (entry.category === 'Greetings' && entry.id !== 'meta-identity') {
      continue;
    }

    const entryMatch = scoreEntry(entry, preprocessed);
    let similarity = entryMatch.score;

    // Also measure partial token & character closeness against sample questions
    const primarySample = entry.sampleQuestions[0] ?? entry.title;
    const samplePre = preprocessText(primarySample);

    for (const token of preprocessed.filteredTokens) {
      for (const sampleToken of samplePre.filteredTokens) {
        if (token === sampleToken) {
          similarity += 18;
        } else if (token.length >= 4 && sampleToken.length >= 4) {
          const dist = levenshteinDistance(token, sampleToken);
          if (dist <= 3) {
            similarity += Math.max(4, 14 - dist * 3);
          }
        } else if (
          token.length >= 3 &&
          sampleToken.startsWith(token.slice(0, 3))
        ) {
          similarity += 5;
        }
      }
    }

    // Whole-string normalized closeness tie-breaker
    const maxLen = Math.max(
      preprocessed.normalized.length,
      samplePre.normalized.length,
      1
    );
    const wholeDist = levenshteinDistance(
      preprocessed.normalized,
      samplePre.normalized
    );
    const ratioScore = Math.max(0, 1 - wholeDist / maxLen) * 15;
    similarity += ratioScore;

    scored.push({
      question: primarySample,
      similarity,
    });
  }

  scored.sort((a, b) => b.similarity - a.similarity);

  const unique: string[] = [];
  for (const item of scored) {
    if (!unique.includes(item.question)) {
      unique.push(item.question);
    }
    if (unique.length >= limit) break;
  }

  return unique;
}

/**
 * Generates an empty NlpAnalysis object when no predefined entry matched.
 */
export function buildUnmatchedAnalysis(input: string): NlpAnalysis {
  const preprocessed = preprocessText(input);
  return {
    original: preprocessed.original,
    normalized: preprocessed.normalized,
    tokens: preprocessed.tokens,
    filteredTokens: preprocessed.filteredTokens,
    matchedKeywords: [],
    fuzzyMatches: [],
    confidence: 0,
  };
}

/**
 * Friendly fallback response when neither predefined matching nor Gemini API
 * can answer the user's question.
 */
export function getFallbackResponse(input: string): string {
  const trimmed = input.trim();
  const preview = trimmed.length > 60 ? `${trimmed.slice(0, 57)}...` : trimmed;

  return `I couldn't find a direct predefined match for "${preview}", and my live Gemini AI connection is currently unavailable.\n\nYou can still ask me about:\n- **Greetings:** Hello, Good morning, Who are you?\n- **Artificial Intelligence:** AI, Machine Learning, Deep Learning, NLP, Generative AI\n- **Programming:** Python, JavaScript, TypeScript, React, HTML & CSS, Git, APIs\n- **Technology & General Knowledge:** Cloud computing, Cybersecurity, Internet, Databases, Solar System, Speed of light`;
}
