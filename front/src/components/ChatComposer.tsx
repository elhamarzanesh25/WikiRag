import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Loader2, Send } from 'lucide-react';
import { MAX_QUESTION_LENGTH, validateQuestion } from '../services/ragApi';

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  isLoading: boolean;
  onSubmit: (trimmedQuestion: string) => void;
}

export function ChatComposer({
  value,
  onChange,
  isLoading,
  onSubmit,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const trimmedLength = value.trim().length;
  const isOverLimit = trimmedLength > MAX_QUESTION_LENGTH;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [value]);

  const attemptSubmit = () => {
    if (isLoading) return;
    const check = validateQuestion(value);
    if (!check.valid) {
      setValidationError(check.error ?? 'Invalid question.');
      return;
    }
    setValidationError(null);
    onSubmit(check.trimmed);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    attemptSubmit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      attemptSubmit();
    }
  };

  const handleInputChange = (next: string) => {
    onChange(next);
    if (validationError) {
      const check = validateQuestion(next);
      if (check.valid) {
        setValidationError(null);
      }
    }
  };

  return (
    <div className="shrink-0 border-t border-white/[0.08] bg-[#060A0F]/85 backdrop-blur-xl">
      <form
        onSubmit={handleFormSubmit}
        className="mx-auto max-w-4xl px-4 py-3 sm:px-6 sm:py-4"
      >
        {validationError && (
          <p
            role="alert"
            className="mb-2 text-xs font-medium text-rose-300"
          >
            {validationError}
          </p>
        )}

        <div
          className={`rounded-2xl border bg-white/[0.035] p-3 backdrop-blur-xl transition-colors ${
            isOverLimit || validationError
              ? 'border-rose-400/50 focus-within:border-rose-400/70'
              : 'border-white/[0.1] focus-within:border-cyan-400/45'
          }`}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            dir="auto"
            value={value}
            disabled={isLoading}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question in Persian... (Enter to send, Shift+Enter for new line)"
            aria-label="Ask a question in Persian"
            className="block max-h-[168px] w-full resize-none bg-transparent px-1 py-1 font-persian text-[15px] leading-relaxed text-slate-100 placeholder:font-sans placeholder:text-sm placeholder:text-slate-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />

          <div className="mt-2.5 flex flex-wrap items-center justify-end gap-3 border-t border-white/[0.06] pt-2.5">
            <div className="flex items-center gap-3">
              <span
                className={`font-mono text-xs tabular-nums ${
                  isOverLimit
                    ? 'text-rose-400 font-medium'
                    : trimmedLength >= 900
                      ? 'text-amber-300'
                      : 'text-slate-500'
                }`}
              >
                {trimmedLength} / {MAX_QUESTION_LENGTH}
              </span>

              <button
                type="submit"
                disabled={isLoading || trimmedLength === 0 || isOverLimit}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:bg-cyan-500/30 disabled:text-slate-950/60 whitespace-nowrap cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Sending</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Send</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
