import type {
  ChatRequest,
  ChatResponse,
  FastAPIValidationDetail,
  HealthResponse,
  PersonalInfo,
  PreferenceUser,
  RagErrorType,
  SourceItem,
  ToolResult,
  UserProfile,
} from '../types/rag';

export const MAX_QUESTION_LENGTH = 1000;

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:8080'
).replace(/\/+$/, '');

export class RagApiError extends Error {
  public readonly errorType: RagErrorType;
  public readonly statusCode: number | null;
  public readonly details?: string[];

  constructor(
    errorType: RagErrorType,
    statusCode: number | null,
    message: string,
    details?: string[]
  ) {
    super(message);
    this.name = 'RagApiError';
    this.errorType = errorType;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function validateQuestion(raw: string): {
  valid: boolean;
  trimmed: string;
  error?: string;
} {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return {
      valid: false,
      trimmed,
      error: 'لطفاً پیش از ارسال، سؤال خود را وارد کنید.',
    };
  }
  if (trimmed.length > MAX_QUESTION_LENGTH) {
    return {
      valid: false,
      trimmed,
      error: `طول سؤال از سقف ${MAX_QUESTION_LENGTH} کاراکتر بیشتر است (${trimmed.length}/${MAX_QUESTION_LENGTH}).`,
    };
  }
  return { valid: true, trimmed };
}

export async function checkHealth(signal?: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/health`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal,
    });

    if (!response.ok) {
      return false;
    }

    const data = (await response.json()) as Partial<HealthResponse>;
    return data?.status === 'ok';
  } catch {
    return false;
  }
}

function parse422Details(payload: unknown): string[] {
  if (
    payload &&
    typeof payload === 'object' &&
    'detail' in payload &&
    Array.isArray((payload as { detail: unknown }).detail)
  ) {
    return (payload as { detail: FastAPIValidationDetail[] }).detail.map(
      (item) => {
        const field =
          Array.isArray(item.loc) && item.loc.length > 0
            ? String(item.loc[item.loc.length - 1])
            : 'input';
        return `${field}: ${item.msg}`;
      }
    );
  }
  return ['ورودی نامعتبر است (خطای 422).'];
}

function normalizeSources(raw: unknown): SourceItem[] {
  if (!Array.isArray(raw)) return [];
  const items: SourceItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const obj = entry as Record<string, unknown>;
    const docId =
      typeof obj.document_id === 'number' || typeof obj.document_id === 'string'
        ? obj.document_id
        : 0;
    const text = typeof obj.text === 'string' ? obj.text : '';
    if (text.trim().length > 0 || obj.document_id !== undefined) {
      items.push({ document_id: docId, text });
    }
  }
  return items;
}

function normalizeToolResults(raw: unknown): ToolResult[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item && typeof item === 'object' && !Array.isArray(item))
    )
    .map((obj) => ({
      tool:
        typeof obj.tool === 'string' && obj.tool.trim().length > 0
          ? obj.tool
          : 'unknown',
      status:
        typeof obj.status === 'string' && obj.status.trim().length > 0
          ? obj.status
          : 'unknown',
      output: obj.output ?? null,
    }));
}

function normalizeUserProfile(raw: unknown): UserProfile | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const personalInfo =
    obj.personal_info &&
    typeof obj.personal_info === 'object' &&
    !Array.isArray(obj.personal_info)
      ? (obj.personal_info as PersonalInfo)
      : null;
  const preferenceUser =
    obj.preference_user &&
    typeof obj.preference_user === 'object' &&
    !Array.isArray(obj.preference_user)
      ? (obj.preference_user as PreferenceUser)
      : null;

  if (!personalInfo && !preferenceUser) {
    return null;
  }

  return {
    personal_info: personalInfo,
    preference_user: preferenceUser,
  };
}

function normalizeChatResponse(raw: unknown): ChatResponse {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new RagApiError(
      'invalid',
      null,
      'پاسخ دریافتی از سرور نامعتبر است.'
    );
  }

  const record = raw as Record<string, unknown>;

  const standaloneQuestion =
    typeof record.standalone_question === 'string'
      ? record.standalone_question
      : '';

  const answer = typeof record.answer === 'string' ? record.answer : '';

  if (answer.trim().length === 0) {
    throw new RagApiError(
      'invalid',
      null,
      'پاسخی از سمت سرور دریافت نشد. لطفاً دوباره تلاش کنید.'
    );
  }

  return {
    standalone_question: standaloneQuestion,
    answer,
    sources: normalizeSources(record.sources),
    tool_results: normalizeToolResults(record.tool_results),
    user_profile: normalizeUserProfile(record.user_profile),
  };
}

export async function sendChatQuestion(
  request: ChatRequest,
  signal?: AbortSignal
): Promise<ChatResponse> {
  const userId = request.user_id?.trim();
  if (!userId) {
    throw new RagApiError(
      'validation',
      null,
      'شناسهٔ گفت‌وگو نامعتبر است.'
    );
  }

  const payload: ChatRequest = {
    user_id: userId,
    question: request.question.trim(),
  };

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new RagApiError(
      'network',
      null,
      `امکان برقراری ارتباط با سرور (${API_BASE_URL}) وجود ندارد. لطفاً از فعال بودن سرور مطمئن شوید.`
    );
  }

  let jsonBody: unknown = null;
  let jsonParseFailed = false;
  try {
    jsonBody = await response.json();
  } catch {
    jsonBody = null;
    jsonParseFailed = true;
  }

  if (response.status === 422) {
    const details = parse422Details(jsonBody);
    throw new RagApiError(
      'validation',
      422,
      'ورودی نامعتبر است (خطای 422).',
      details
    );
  }

  if (response.status === 502) {
    const serverDetail =
      jsonBody &&
      typeof jsonBody === 'object' &&
      'detail' in jsonBody &&
      typeof (jsonBody as { detail: unknown }).detail === 'string'
        ? (jsonBody as { detail: string }).detail
        : 'خطا در پردازش سؤال. لطفاً دوباره تلاش کنید.';

    throw new RagApiError('server', 502, serverDetail);
  }

  if (!response.ok) {
    const fallbackDetail =
      jsonBody &&
      typeof jsonBody === 'object' &&
      'detail' in jsonBody &&
      typeof (jsonBody as { detail: unknown }).detail === 'string'
        ? (jsonBody as { detail: string }).detail
        : `خطای غیرمنتظره از سمت سرور (کد ${response.status}).`;

    throw new RagApiError('unknown', response.status, fallbackDetail);
  }

  if (jsonParseFailed) {
    throw new RagApiError(
      'invalid',
      response.status,
      'پاسخ دریافتی از سرور قالب JSON معتبر ندارد.'
    );
  }

  return normalizeChatResponse(jsonBody);
}
