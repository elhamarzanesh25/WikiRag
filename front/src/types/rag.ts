export interface HealthResponse {
  status: string;
}

export interface ChatRequest {
  user_id: string;
  question: string;
}

export interface SourceItem {
  document_id: string | number;
  text: string;
}

export type ToolStatus = 'success' | 'error' | 'not_found' | string;

export interface ToolResult {
  tool: string;
  status: ToolStatus;
  output: unknown;
}

export interface PersonalInfo {
  name?: string | null;
  age?: string | number | null;
  gender?: string | null;
  job?: string | null;
  city?: string | null;
  country?: string | null;
  education?: string | null;
  other?: unknown[] | null;
  [key: string]: unknown;
}

export interface PreferenceUser {
  answer_length?: string | null;
  tone?: string | null;
  language?: string | null;
  format?: string | null;
  explanation_level?: string | null;
  interests?: unknown[] | null;
  goals?: unknown[] | null;
  other?: unknown[] | null;
  [key: string]: unknown;
}

export interface UserProfile {
  personal_info?: PersonalInfo | null;
  preference_user?: PreferenceUser | null;
}

export interface ChatResponse {
  standalone_question: string;
  answer: string;
  sources: SourceItem[];
  tool_results: ToolResult[];
  user_profile: UserProfile | null;
}

export interface MessageContext {
  standalone_question: string;
  sources: SourceItem[];
  tool_results: ToolResult[];
  user_profile: UserProfile | null;
}

export interface FastAPIValidationDetail {
  loc: Array<string | number>;
  msg: string;
  type: string;
}

export type RagErrorType =
  | 'validation'
  | 'server'
  | 'network'
  | 'invalid'
  | 'unknown';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  context?: MessageContext;
  showContext?: boolean;
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export interface ChatErrorState {
  errorType: RagErrorType;
  statusCode: number | null;
  message: string;
  details?: string[];
  retryQuestion: string;
}

export type ApiHealthStatus = 'checking' | 'connected' | 'unreachable';
