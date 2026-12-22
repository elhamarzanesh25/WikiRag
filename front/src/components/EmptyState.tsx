import { ArrowUpLeft, Sparkles } from 'lucide-react';

interface EmptyStateProps {
  onSelectPrompt: (prompt: string) => void;
  isLoading: boolean;
}

const SAMPLE_QUESTIONS = [
  'تخت جمشید در کجا واقع شده و چه زمانی ساخته شد؟',
  'نظریه نسبیت عام چیست و چه کسی آن را ارائه داد؟',
  'جاده ابریشم چه نقشی در تاریخ تجارت جهانی داشت؟',
];

export function EmptyState({ onSelectPrompt, isLoading }: EmptyStateProps) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center py-8 text-center">
      <div className="w-full rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6 sm:p-8 backdrop-blur-xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/25 bg-cyan-500/10 text-cyan-300">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white [text-wrap:balance]">
          Wikipedia Knowledge Assistant
        </h1>

        <p
          dir="rtl"
          className="mt-2 font-persian text-sm sm:text-base font-medium text-cyan-300"
        >
          آموزش دیده با مقالات ویکی پدیا
        </p>

        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-400">
          Ask any question below. Responses are retrieved directly from
          the Wikipedia knowledge base and displayed with source attribution.
        </p>

        <div className="mt-6 border-t border-white/[0.07] pt-5">
          <p className="mb-3 text-xs font-medium text-slate-400">
            Try a sample Persian question
          </p>
          <div className="flex flex-col gap-2">
            {SAMPLE_QUESTIONS.map((sample) => (
              <button
                key={sample}
                type="button"
                disabled={isLoading}
                onClick={() => onSelectPrompt(sample)}
                dir="rtl"
                className="group flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-2.5 text-right font-persian text-sm text-slate-200 transition-colors hover:border-cyan-400/35 hover:bg-cyan-500/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                <span className="leading-relaxed">{sample}</span>
                <ArrowUpLeft
                  className="h-4 w-4 shrink-0 text-slate-500 transition-colors group-hover:text-cyan-300"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
