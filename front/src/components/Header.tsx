import { BookOpenCheck, PanelLeft, RefreshCw, Trash2, Wifi, WifiOff } from 'lucide-react';
import type { ApiHealthStatus } from '../types/rag';

interface HeaderProps {
  healthStatus: ApiHealthStatus;
  onRefreshHealth: () => void;
  hasMessages: boolean;
  isLoading: boolean;
  onClearChat: () => void;
  onOpenSidebar: () => void;
}

export function Header({
  healthStatus,
  onRefreshHealth,
  hasMessages,
  isLoading,
  onClearChat,
  onOpenSidebar,
}: HeaderProps) {
  return (
    <header className="shrink-0 z-20 border-b border-white/[0.08] bg-[#060A0F]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open chat history"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-slate-300 transition-colors hover:border-cyan-400/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 lg:hidden cursor-pointer"
          >
            <PanelLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-500/10 text-cyan-300">
            <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="truncate text-base font-semibold tracking-tight text-slate-100 whitespace-nowrap">
            WikiRAG Chat
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRefreshHealth}
            disabled={healthStatus === 'checking'}
            title="Check backend health (GET /api/health)"
            className="inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-cyan-400/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {healthStatus === 'connected' && (
              <>
                <Wifi className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                <span>API Connected</span>
              </>
            )}
            {healthStatus === 'checking' && (
              <>
                <RefreshCw
                  className="h-3.5 w-3.5 animate-spin text-cyan-300"
                  aria-hidden="true"
                />
                <span>Checking API</span>
              </>
            )}
            {healthStatus === 'unreachable' && (
              <>
                <WifiOff className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                <span className="text-rose-300">API Offline · Retry</span>
              </>
            )}
          </button>

          {hasMessages && (
            <button
              type="button"
              onClick={onClearChat}
              disabled={isLoading}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-white/20 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Chat</span>
            </button>
          )}
        </div>
      </div>

      {/* Requested Persian top banner + English clarification */}
      <div className="border-t border-white/[0.05] bg-cyan-500/[0.04]">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <p className="text-xs text-slate-400">
            Ask in Persian · Answers retrieved from knowledge base
          </p>
          <p
            dir="rtl"
            className="font-persian text-xs sm:text-sm font-medium text-cyan-300"
          >
            آموزش دیده با مقالات ویکی پدیا
          </p>
        </div>
      </div>
    </header>
  );
}
