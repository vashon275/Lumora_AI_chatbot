export type MessageRole = 'user' | 'assistant';

export type ResponseSource = 'predefined' | 'gemini' | 'fallback';

export type FeedbackVote = 'up' | 'down';

export type KnowledgeCategory =
  | 'Greetings'
  | 'Artificial Intelligence'
  | 'Programming'
  | 'Technology'
  | 'General Knowledge';

export interface NlpAnalysis {
  original: string;
  normalized: string;
  tokens: string[];
  filteredTokens: string[];
  matchedKeywords: string[];
  fuzzyMatches?: string[];
  matchedCategory?: KnowledgeCategory;
  matchedEntryId?: string;
  confidence: number;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  source?: ResponseSource;
  category?: KnowledgeCategory;
  nlpAnalysis?: NlpAnalysis;
  apiNotice?: string;
  suggestions?: string[];
  userQuestion?: string;
  vote?: FeedbackVote;
}

export interface ChatApiRequest {
  message: string;
  sessionId?: string;
  history: Array<{
    role: MessageRole;
    content: string;
  }>;
}

export interface ChatApiResponse {
  reply: string;
  source: ResponseSource;
  category?: KnowledgeCategory;
  nlpAnalysis: NlpAnalysis;
  suggestions?: string[];
  apiUnavailable?: boolean;
  apiNotice?: string;
}
