import { Component, useEffect, useState, type ReactNode } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  HelpCircle,
  MessageSquareQuote,
  RotateCcw,
  ServerCrash,
  User,
  WifiOff,
  Wrench,
} from 'lucide-react';
import type {
  ChatErrorState,
  Message,
  SourceItem,
  ToolResult,
  UserProfile,
} from '../types/rag';

const SOURCE_TEXT_PREVIEW_LIMIT = 260;

const PERSONAL_INFO_LABELS: Record<string, string> = {
  name: 'نام',
  age: 'سن',
  gender: 'جنسیت',
  job: 'شغل',
  city: 'شهر',
  country: 'کشور',
  education: 'تحصیلات',
  other: 'سایر',
};

const PREFERENCE_USER_LABELS: Record<string, string> = {
  answer_length: 'طول پاسخ',
  tone: 'لحن',
  language: 'زبان',
  format: 'قالب پاسخ',
  explanation_level: 'سطح توضیح',
  interests: 'علایق',
  goals: 'اهداف',
  other: 'سایر',
};

const KNOWN_TOOL_OUTPUT_RENDERED = new Set([
  'search_knowledge',
  'search_in_memory',
  'calculator',
  'years_between',
  'convert_date',
  'get_article',
  'send_telegram_msg',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function formatPlainValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function hasNonEmptyProfileValue(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'number' || typeof value === 'boolean') return true;
  if (Array.isArray(value)) {
    return value.some((item) => hasNonEmptyProfileValue(item));
  }
  if (isRecord(value)) {
    return Object.keys(value).length > 0;
  }
  return false;
}

function getProfileEntries(
  record: Record<string, unknown> | null | undefined,
  labels: Record<string, string>
): Array<{ key: string; label: string; value: unknown }> {
  if (!isRecord(record)) return [];
  const rows: Array<{ key: string; label: string; value: unknown }> = [];
  for (const [key, value] of Object.entries(record)) {
    if (!hasNonEmptyProfileValue(value)) continue;
    rows.push({
      key,
      label: labels[key] ?? key,
      value,
    });
  }
  return rows;
}

class DetailsErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="mt-3 rounded-xl border border-rose-400/25 bg-rose-950/20 p-3.5 font-persian text-xs text-rose-200"
        >
          امکان نمایش جزئیات این پیام وجود ندارد.
        </div>
      );
    }
    return this.props.children;
  }
}

function SourceCard({ source }: { source: SourceItem }) {
  const [expanded, setExpanded] = useState(false);
  const text = typeof source.text === 'string' ? source.text : '';
  const isLong =
    text.length > SOURCE_TEXT_PREVIEW_LIMIT || text.split('\n').length > 4;
  const displayedText =
    isLong && !expanded
      ? `${text.slice(0, SOURCE_TEXT_PREVIEW_LIMIT).trimEnd()}…`
      : text;

  return (
    <div
      dir="rtl"
      className="rounded-lg border border-white/[0.06] bg-black/35 p-3 space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-persian text-xs font-medium text-cyan-300 tabular-nums">
          سند شمارهٔ {String(source.document_id)}
        </span>
      </div>

      {text.trim().length > 0 && (
        <div className="space-y-1.5">
          <p className="text-sm leading-[1.85] text-slate-200 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
            {displayedText}
          </p>
          {isLong && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 transition-colors hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 cursor-pointer"
            >
              <span>{expanded ? 'نمایش کمتر' : 'نمایش بیشتر'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function GetArticleParagraphs({
  paragraphs,
}: {
  paragraphs: string[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-cyan-300 transition-colors hover:border-cyan-400/30 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 cursor-pointer"
      >
        <span>
          {open
            ? 'بستن پاراگراف‌ها'
            : `نمایش پاراگراف‌ها (${paragraphs.length})`}
        </span>
        {open ? (
          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border border-white/[0.06] bg-black/40 p-3">
          {paragraphs.map((para, idx) => (
            <p
              key={idx}
              className="text-xs leading-[1.85] text-slate-200 whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
            >
              {para}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

function ToolOutputView({ tool, status, output }: ToolResult) {
  if (output === null || output === undefined) {
    return (
      <p className="text-xs text-slate-400">خروجی ثبت نشده است.</p>
    );
  }

  if (typeof output === 'string') {
    if (output.trim().length === 0) {
      return <p className="text-xs text-slate-400">خروجی خالی است.</p>;
    }
    return (
      <p
        dir="auto"
        className={`text-xs leading-[1.85] whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${
          status === 'error' ? 'text-rose-200' : 'text-slate-200'
        }`}
      >
        {output}
      </p>
    );
  }

  if (!isRecord(output)) {
    return (
      <pre
        dir="ltr"
        className="max-h-48 overflow-auto rounded-lg border border-white/[0.06] bg-black/40 p-2.5 font-mono text-xs text-slate-200 whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
      >
        {formatPlainValue(output)}
      </pre>
    );
  }

  // Error shape inside output or error status
  const outputStatus =
    typeof output.status === 'string' ? output.status : status;
  if (
    status === 'error' ||
    outputStatus === 'error' ||
    typeof output.error === 'string'
  ) {
    const errorMsg =
      typeof output.error === 'string' && output.error.trim().length > 0
        ? output.error
        : formatPlainValue(output);
    return (
      <div className="rounded-lg border border-rose-400/25 bg-rose-950/25 p-2.5 text-xs leading-relaxed text-rose-200 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
        {errorMsg}
      </div>
    );
  }

  if (tool === 'search_knowledge') {
    const results = Array.isArray(output.results) ? output.results : [];
    return (
      <p className="text-xs text-slate-200 tabular-nums">
        تعداد نتایج بازیابی‌شده: {results.length}
      </p>
    );
  }

  if (tool === 'search_in_memory') {
    const results = Array.isArray(output.results)
      ? output.results
          .map((r) => (typeof r === 'string' ? r : formatPlainValue(r)))
          .filter((r) => r.trim().length > 0)
      : [];

    if (results.length === 0) {
      return (
        <p className="text-xs text-slate-400">موردی در حافظه یافت نشد.</p>
      );
    }

    return (
      <ul className="max-h-48 space-y-2 overflow-y-auto">
        {results.map((item, idx) => (
          <li
            key={idx}
            dir="auto"
            className="rounded-lg border border-white/[0.06] bg-black/40 p-2.5 text-xs leading-[1.85] text-slate-200 whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
          >
            {item}
          </li>
        ))}
      </ul>
    );
  }

  if (tool === 'calculator') {
    if (output.result !== undefined && output.result !== null) {
      return (
        <p className="text-xs text-slate-200">
          نتیجه:{' '}
          <span dir="ltr" className="font-mono text-cyan-300 tabular-nums">
            {formatPlainValue(output.result)}
          </span>
        </p>
      );
    }
  }

  if (tool === 'years_between') {
    if (output.years !== undefined && output.years !== null) {
      return (
        <p className="text-xs text-slate-200 tabular-nums">
          فاصله زمانی: {formatPlainValue(output.years)} سال
        </p>
      );
    }
  }

  if (tool === 'convert_date') {
    if (
      output.converted_date !== undefined &&
      output.converted_date !== null
    ) {
      return (
        <p className="text-xs text-slate-200">
          تاریخ تبدیل‌شده:{' '}
          <span dir="auto" className="font-medium text-cyan-300">
            {formatPlainValue(output.converted_date)}
          </span>
        </p>
      );
    }
  }

  if (tool === 'get_article') {
    const title =
      typeof output.title === 'string' && output.title.trim().length > 0
        ? output.title
        : null;
    const articleId =
      output.article_id !== undefined && output.article_id !== null
        ? String(output.article_id)
        : null;
    const paragraphs = Array.isArray(output.paragraphs)
      ? output.paragraphs
          .map((p) => (typeof p === 'string' ? p : formatPlainValue(p)))
          .filter((p) => p.trim().length > 0)
      : [];

    if (title || articleId || paragraphs.length > 0) {
      return (
        <div className="space-y-2">
          {(title || articleId) && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
              {title && <span className="font-medium">{title}</span>}
              {articleId && (
                <span className="text-slate-400 tabular-nums">
                  شناسه مقاله: {articleId}
                </span>
              )}
            </div>
          )}
          {paragraphs.length > 0 && (
            <GetArticleParagraphs paragraphs={paragraphs} />
          )}
        </div>
      );
    }
  }

  if (tool === 'send_telegram_msg') {
    if (output.messages_sent !== undefined && output.messages_sent !== null) {
      return (
        <p className="text-xs text-slate-200 tabular-nums">
          پیام‌های ارسال‌شده: {formatPlainValue(output.messages_sent)}
        </p>
      );
    }
  }

  // Fallback for unknown tools or known tools missing expected fields
  if (!KNOWN_TOOL_OUTPUT_RENDERED.has(tool) || Object.keys(output).length > 0) {
    return (
      <pre
        dir="ltr"
        className="max-h-52 overflow-auto rounded-lg border border-white/[0.06] bg-black/40 p-2.5 font-mono text-xs leading-relaxed text-slate-200 whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
      >
        {formatPlainValue(output)}
      </pre>
    );
  }

  return <p className="text-xs text-slate-400">اطلاعاتی ثبت نشده است.</p>;
}

function ToolResultCard({ item }: { item: ToolResult }) {
  const status = item.status;
  const isSuccess = status === 'success';
  const isError = status === 'error';
  const isNotFound = status === 'not_found';

  const statusClasses = isSuccess
    ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-300'
    : isError
      ? 'border-rose-400/25 bg-rose-500/10 text-rose-300'
      : isNotFound
        ? 'border-amber-400/25 bg-amber-500/10 text-amber-300'
        : 'border-white/10 bg-white/[0.04] text-slate-300';

  const statusLabel = isSuccess
    ? 'موفق'
    : isError
      ? 'خطا'
      : isNotFound
        ? 'یافت نشد'
        : String(status || 'نامشخص');

  return (
    <div
      dir="rtl"
      className="rounded-lg border border-white/[0.06] bg-black/35 p-3 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2">
        <span
          dir="ltr"
          className="truncate font-mono text-xs font-medium text-slate-100"
        >
          {item.tool || 'unknown'}
        </span>

        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${statusClasses}`}
        >
          {isSuccess ? (
            <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
          ) : isError ? (
            <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
          ) : isNotFound ? (
            <HelpCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
          ) : null}
          <span className="font-persian">{statusLabel}</span>
        </span>
      </div>

      <ToolOutputView
        tool={item.tool}
        status={item.status}
        output={item.output}
      />
    </div>
  );
}

function ProfileRowList({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ key: string; label: string; value: unknown }>;
}) {
  if (rows.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-cyan-300/90">{title}</p>
      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {rows.map(({ key, label, value }) => (
          <div
            key={key}
            className="rounded-lg border border-white/[0.06] bg-black/35 p-2.5"
          >
            <dt className="text-[11px] font-medium text-slate-400">{label}</dt>
            <dd className="mt-1 text-xs leading-relaxed text-slate-200 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
              {Array.isArray(value) ? (
                <ul className="space-y-1">
                  {value
                    .filter((item) => hasNonEmptyProfileValue(item))
                    .map((item, idx) => (
                      <li key={idx}>• {formatPlainValue(item)}</li>
                    ))}
                </ul>
              ) : (
                formatPlainValue(value)
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function UserProfileSection({ profile }: { profile: UserProfile }) {
  const personalRows = getProfileEntries(
    profile.personal_info,
    PERSONAL_INFO_LABELS
  );
  const preferenceRows = getProfileEntries(
    profile.preference_user,
    PREFERENCE_USER_LABELS
  );

  if (personalRows.length === 0 && preferenceRows.length === 0) {
    return null;
  }

  return (
    <section className="rounded-xl border border-white/[0.07] bg-black/30 p-3.5 space-y-3">
      <div className="flex items-center gap-2">
        <User className="h-3.5 w-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
        <h4 className="text-xs font-semibold text-cyan-300">پروفایل کاربر</h4>
      </div>

      <div className="space-y-3">
        <ProfileRowList title="اطلاعات فردی" rows={personalRows} />
        <ProfileRowList title="ترجیحات کاربر" rows={preferenceRows} />
      </div>
    </section>
  );
}

interface MessageItemProps {
  message: Message;
  onToggleContext: (messageId: string) => void;
}

export function MessageItem({ message, onToggleContext }: MessageItemProps) {
  const [copied, setCopied] = useState(false);

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl border border-cyan-400/25 bg-cyan-500/[0.11] px-4 py-3 backdrop-blur-md">
          <p
            dir="auto"
            className="font-persian text-[15px] leading-[1.8] text-slate-50 whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
          >
            {message.content}
          </p>
        </div>
      </div>
    );
  }

  const context =
    message.context && typeof message.context === 'object'
      ? message.context
      : undefined;
  const answerText = typeof message.content === 'string' ? message.content : '';
  const detailsOpen = Boolean(message.showContext);
  const canCopy = answerText.length > 0;

  const standaloneQuestion =
    typeof context?.standalone_question === 'string' &&
    context.standalone_question.trim().length > 0
      ? context.standalone_question
      : null;

  const sources = Array.isArray(context?.sources) ? context.sources : [];
  const toolResults = Array.isArray(context?.tool_results)
    ? context.tool_results
    : [];

  const profileData = context?.user_profile ?? null;
  const hasProfileData =
    profileData !== null &&
    (getProfileEntries(profileData.personal_info, PERSONAL_INFO_LABELS).length >
      0 ||
      getProfileEntries(profileData.preference_user, PREFERENCE_USER_LABELS)
        .length > 0);

  const hasDetails = Boolean(
    standaloneQuestion ||
      sources.length > 0 ||
      toolResults.length > 0 ||
      hasProfileData
  );

  const handleCopy = async () => {
    if (!canCopy) return;
    try {
      await navigator.clipboard.writeText(answerText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <div className="flex justify-start [overflow-anchor:none]">
      <article className="w-full max-w-[94%] sm:max-w-[88%] rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 sm:p-5 backdrop-blur-xl">
        <div
          dir="rtl"
          className="font-persian text-[15.5px] leading-[1.9] text-slate-100 whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
        >
          {answerText}
        </div>

        {/* Action bar */}
        <div
          dir="rtl"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3 text-xs text-slate-400 font-persian"
        >
          <div className="flex items-center gap-3">
            {canCopy && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 whitespace-nowrap cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                    <span className="text-cyan-300">کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>کپی</span>
                  </>
                )}
              </button>
            )}

            {hasDetails && (
              <button
                type="button"
                onClick={() => onToggleContext(message.id)}
                aria-expanded={detailsOpen}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-cyan-300 transition-colors hover:bg-cyan-500/10 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 whitespace-nowrap cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>جزئیات</span>
                {detailsOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Collapsible «جزئیات» */}
        {hasDetails && detailsOpen && context && (
          <DetailsErrorBoundary>
            <div
              dir="rtl"
              className="mt-3 space-y-3.5 border-t border-white/[0.07] pt-3.5 font-persian"
            >
              {/* 1. Standalone question */}
              {standaloneQuestion && (
                <section className="rounded-xl border border-white/[0.07] bg-black/30 p-3.5 space-y-2">
                  <div className="flex items-center gap-2">
                    <MessageSquareQuote
                      className="h-3.5 w-3.5 text-cyan-300 shrink-0"
                      aria-hidden="true"
                    />
                    <h4 className="text-xs font-semibold text-cyan-300">
                      سؤال مستقل
                    </h4>
                  </div>
                  <p
                    dir="auto"
                    className="text-sm leading-[1.85] text-slate-200 whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
                  >
                    {standaloneQuestion}
                  </p>
                </section>
              )}

              {/* 2. Sources */}
              {sources.length > 0 && (
                <section className="rounded-xl border border-white/[0.07] bg-black/30 p-3.5 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <BookOpen
                      className="h-3.5 w-3.5 text-cyan-300 shrink-0"
                      aria-hidden="true"
                    />
                    <h4 className="text-xs font-semibold text-cyan-300">
                      منابع
                    </h4>
                  </div>

                  <div className="space-y-2.5">
                    {sources.map((src, idx) => (
                      <SourceCard
                        key={`${src.document_id}-${idx}`}
                        source={src}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* 3. Tools */}
              {toolResults.length > 0 && (
                <section className="rounded-xl border border-white/[0.07] bg-black/30 p-3.5 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Wrench
                      className="h-3.5 w-3.5 text-cyan-300 shrink-0"
                      aria-hidden="true"
                    />
                    <h4 className="text-xs font-semibold text-cyan-300">
                      ابزارها
                    </h4>
                  </div>

                  <div className="space-y-2.5">
                    {toolResults.map((item, idx) => (
                      <ToolResultCard
                        key={`${item.tool}-${idx}`}
                        item={item}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* 4. User Profile */}
              {hasProfileData && profileData && (
                <UserProfileSection profile={profileData} />
              )}
            </div>
          </DetailsErrorBoundary>
        )}
      </article>
    </div>
  );
}

interface ErrorCardProps {
  error: ChatErrorState;
  isLoading: boolean;
  onRetry: (question: string) => void;
}

export function ErrorCard({ error, isLoading, onRetry }: ErrorCardProps) {
  const isNetwork = error.errorType === 'network';
  const isServer502 = error.errorType === 'server';
  const isValidation422 = error.errorType === 'validation';
  const isInvalid = error.errorType === 'invalid';

  const title = isNetwork
    ? 'خطای شبکه — عدم دسترسی به سرور'
    : isServer502
      ? 'خطای پردازش سرور (502)'
      : isValidation422
        ? 'خطای اعتبارسنجی ورودی (422)'
        : isInvalid
          ? 'پاسخ نامعتبر از سرور'
          : `خطا در ارسال درخواست${error.statusCode ? ` (${error.statusCode})` : ''}`;

  const Icon = isNetwork
    ? WifiOff
    : isServer502
      ? ServerCrash
      : AlertTriangle;

  return (
    <div className="flex justify-start">
      <div
        role="alert"
        dir="rtl"
        className="w-full max-w-[92%] sm:max-w-[85%] rounded-2xl border border-rose-400/25 bg-rose-950/20 p-4 backdrop-blur-md font-persian"
      >
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-400/25 bg-rose-500/10 text-rose-300">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-rose-200">{title}</h3>

            <p
              dir="auto"
              className="mt-1.5 text-sm leading-relaxed text-rose-100/90 whitespace-pre-wrap break-words"
            >
              {error.message}
            </p>

            {error.details && error.details.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs font-mono text-rose-200/80">
                {error.details.map((detail, idx) => (
                  <li key={idx} className="break-words">
                    · {detail}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => onRetry(error.retryQuestion)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-rose-300/25 bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-100 transition-colors hover:bg-rose-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>تلاش مجدد</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LoadingMessage() {
  const [elapsedTenths, setElapsedTenths] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const interval = window.setInterval(() => {
      setElapsedTenths(Math.floor((Date.now() - startedAt) / 100));
    }, 100);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="flex justify-start" aria-live="polite" aria-busy="true">
      <div
        dir="rtl"
        className="w-full max-w-[94%] sm:max-w-[88%] rounded-2xl border border-cyan-400/20 bg-white/[0.03] p-4 sm:p-5 backdrop-blur-xl font-persian"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm font-medium text-cyan-300">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-300" />
            <span>در حال جستجو و تولید پاسخ...</span>
          </div>
          <span
            dir="ltr"
            className="font-mono text-xs tabular-nums text-slate-400"
          >
            {(elapsedTenths / 10).toFixed(1)}s
          </span>
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="h-3 w-11/12 animate-pulse rounded bg-white/[0.07]" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-white/[0.05]" />
        </div>
      </div>
    </div>
  );
}
