import { Loader2, MessageSquare, Plus, Trash2, X } from 'lucide-react';
import type { Chat } from '../types/rag';

interface ChatSidebarProps {
  chats: Chat[];
  activeChatId: string;
  loadingByChatId: Record<string, boolean>;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNewChat: () => void;
  onSelectChat: (chatId: string) => void;
  onDeleteChat: (chatId: string) => void;
}

function formatShortTime(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

export function ChatSidebar({
  chats,
  activeChatId,
  loadingByChatId,
  mobileOpen,
  onCloseMobile,
  onNewChat,
  onSelectChat,
  onDeleteChat,
}: ChatSidebarProps) {
  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-3.5 py-3">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-2 text-sm font-medium text-cyan-200 transition-colors hover:border-cyan-400/50 hover:bg-cyan-500/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>New Chat</span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close chat history"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="px-4 pt-3 pb-1.5">
        <p className="text-[11px] font-medium text-slate-500">
          Conversations ({chats.length})
        </p>
      </div>

      <nav
        aria-label="Chat history"
        className="flex-1 space-y-1.5 overflow-y-auto px-3 pb-4"
      >
        {chats.map((chat) => {
          const isActive = chat.id === activeChatId;
          const isChatLoading = Boolean(loadingByChatId[chat.id]);
          const msgCount = chat.messages.length;

          return (
            <div
              key={chat.id}
              onClick={() => {
                onSelectChat(chat.id);
                onCloseMobile();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectChat(chat.id);
                  onCloseMobile();
                }
              }}
              role="button"
              tabIndex={0}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 cursor-pointer ${
                isActive
                  ? 'border-cyan-400/30 bg-cyan-500/[0.12] text-white'
                  : 'border-transparent bg-transparent text-slate-300 hover:border-white/[0.07] hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              <div className="shrink-0 text-slate-400">
                {isChatLoading ? (
                  <Loader2
                    className="h-4 w-4 animate-spin text-cyan-300"
                    aria-label="Generating response"
                  />
                ) : (
                  <MessageSquare
                    className={`h-4 w-4 ${isActive ? 'text-cyan-300' : 'text-slate-500'}`}
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p
                  dir="auto"
                  className="truncate font-persian text-sm font-medium leading-snug"
                >
                  {chat.title}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 tabular-nums">
                  <span>{msgCount} {msgCount === 1 ? 'msg' : 'msgs'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatShortTime(chat.updatedAt)}</span>
                </p>
              </div>

              <button
                type="button"
                aria-label={`Delete ${chat.title}`}
                title="Delete chat"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteChat(chat.id);
                }}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 opacity-80 transition-colors hover:bg-rose-500/15 hover:text-rose-300 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 lg:opacity-0 lg:group-hover:opacity-100 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop persistent glassmorphic sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col relative z-20 border-r border-white/[0.08] bg-[#060A0F]/75 backdrop-blur-xl">
        {sidebarContent}
      </aside>

      {/* Mobile / tablet slide-over drawer */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}
      <aside
        aria-label="Conversation sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-white/[0.1] bg-[#060A0F]/95 backdrop-blur-2xl transition-transform duration-200 lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
}
