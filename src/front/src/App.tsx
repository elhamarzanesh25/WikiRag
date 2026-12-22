/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChatComposer } from './components/ChatComposer';
import { ChatSidebar } from './components/ChatSidebar';
import { EmptyState } from './components/EmptyState';
import { Header } from './components/Header';
import { ErrorCard, LoadingMessage, MessageItem } from './components/MessageItem';
import {
  createNewChat,
  DEFAULT_CHAT_TITLE,
  deriveChatTitle,
  loadActiveChatIdFromStorage,
  loadChatsFromStorage,
  saveActiveChatIdToStorage,
  saveChatsToStorage,
} from './services/chatStorage';
import {
  checkHealth,
  RagApiError,
  sendChatQuestion,
} from './services/ragApi';
import type {
  ApiHealthStatus,
  Chat,
  ChatErrorState,
  Message,
} from './types/rag';

function createMessageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getInitialChatState(): { chats: Chat[]; activeChatId: string } {
  const storedChats = loadChatsFromStorage();
  if (storedChats.length > 0) {
    const savedActiveId = loadActiveChatIdFromStorage();
    const hasActive =
      savedActiveId !== null &&
      storedChats.some((chat) => chat.id === savedActiveId);
    return {
      chats: storedChats,
      activeChatId: hasActive ? savedActiveId : storedChats[0].id,
    };
  }

  const initialChat = createNewChat();
  return {
    chats: [initialChat],
    activeChatId: initialChat.id,
  };
}

export default function App() {
  const [initialState] = useState(getInitialChatState);
  const [chats, setChats] = useState<Chat[]>(initialState.chats);
  const [activeChatId, setActiveChatId] = useState<string>(
    initialState.activeChatId
  );
  const [draftsByChatId, setDraftsByChatId] = useState<Record<string, string>>(
    {}
  );
  const [loadingByChatId, setLoadingByChatId] = useState<
    Record<string, boolean>
  >({});
  const [errorsByChatId, setErrorsByChatId] = useState<
    Record<string, ChatErrorState | null>
  >({});
  const [healthStatus, setHealthStatus] = useState<ApiHealthStatus>('checking');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const activeControllersRef = useRef<Record<string, AbortController>>({});
  const inFlightChatIdsRef = useRef<Set<string>>(new Set());

  // Persist chats & selected chat ID to localStorage
  useEffect(() => {
    saveChatsToStorage(chats);
  }, [chats]);

  useEffect(() => {
    saveActiveChatIdToStorage(activeChatId);
  }, [activeChatId]);

  const activeChat = useMemo(() => {
    return chats.find((chat) => chat.id === activeChatId) ?? chats[0];
  }, [chats, activeChatId]);

  const currentInput = draftsByChatId[activeChat.id] ?? '';
  const isActiveChatLoading = Boolean(loadingByChatId[activeChat.id]);
  const activeChatError = errorsByChatId[activeChat.id] ?? null;

  const runHealthCheck = useCallback(async () => {
    setHealthStatus('checking');
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 6000);
    try {
      const ok = await checkHealth(controller.signal);
      setHealthStatus(ok ? 'connected' : 'unreachable');
    } finally {
      window.clearTimeout(timeoutId);
    }
  }, []);

  useEffect(() => {
    void runHealthCheck();
    const controllers = activeControllersRef.current;
    return () => {
      Object.values(controllers).forEach((controller) => controller.abort());
    };
  }, [runHealthCheck]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeChat.id, activeChat.messages.length, isActiveChatLoading, activeChatError]);

  const executeQuestion = useCallback(
    async (
      targetChatId: string,
      trimmedQuestion: string,
      options?: { appendUserMessage?: boolean }
    ) => {
      if (!targetChatId || inFlightChatIdsRef.current.has(targetChatId)) {
        return;
      }

      const appendUser = options?.appendUserMessage ?? true;
      inFlightChatIdsRef.current.add(targetChatId);

      // Clear any previous error for this specific chat
      setErrorsByChatId((prev) => ({
        ...prev,
        [targetChatId]: null,
      }));

      // Append user message and derive title from first message if needed
      if (appendUser) {
        const now = Date.now();
        const userMessage: Message = {
          id: createMessageId(),
          role: 'user',
          content: trimmedQuestion,
          createdAt: now,
        };

        setChats((prev) =>
          prev.map((chat) => {
            if (chat.id !== targetChatId) return chat;
            const shouldUpdateTitle =
              chat.messages.length === 0 && chat.title === DEFAULT_CHAT_TITLE;
            return {
              ...chat,
              title: shouldUpdateTitle
                ? deriveChatTitle(trimmedQuestion)
                : chat.title,
              messages: [...chat.messages, userMessage],
              updatedAt: now,
            };
          })
        );
      }

      setLoadingByChatId((prev) => ({ ...prev, [targetChatId]: true }));
      const controller = new AbortController();
      activeControllersRef.current[targetChatId] = controller;

      try {
        const data = await sendChatQuestion(
          {
            user_id: targetChatId,
            question: trimmedQuestion,
          },
          controller.signal
        );

        setHealthStatus('connected');

        const answerText = data.answer;
        const now = Date.now();
        const assistantMessage: Message = {
          id: createMessageId(),
          role: 'assistant',
          content: answerText,
          createdAt: now,
          context: {
            standalone_question: data.standalone_question,
            sources: data.sources,
            tool_results: data.tool_results,
            user_profile: data.user_profile,
          },
          showContext: false,
        };

        setChats((prev) =>
          prev.map((chat) => {
            if (chat.id !== targetChatId) return chat;
            return {
              ...chat,
              messages: [...chat.messages, assistantMessage],
              updatedAt: now,
            };
          })
        );
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }

        if (err instanceof RagApiError) {
          if (err.errorType === 'network') {
            setHealthStatus('unreachable');
          }
          setErrorsByChatId((prev) => ({
            ...prev,
            [targetChatId]: {
              errorType: err.errorType,
              statusCode: err.statusCode,
              message: err.message,
              details: err.details,
              retryQuestion: trimmedQuestion,
            },
          }));
        } else {
          setErrorsByChatId((prev) => ({
            ...prev,
            [targetChatId]: {
              errorType: 'unknown',
              statusCode: null,
              message:
                'An unexpected error occurred while processing your request.',
              retryQuestion: trimmedQuestion,
            },
          }));
        }
      } finally {
        delete activeControllersRef.current[targetChatId];
        inFlightChatIdsRef.current.delete(targetChatId);
        setLoadingByChatId((prev) => ({ ...prev, [targetChatId]: false }));
      }
    },
    []
  );

  const handleNewChat = () => {
    const newChat = createNewChat();
    setChats((prev) => [newChat, ...prev]);
    setActiveChatId(newChat.id);
  };

  const handleSelectChat = (chatId: string) => {
    setActiveChatId(chatId);
  };

  const handleDeleteChat = (chatId: string) => {
    // Abort any in-flight request belonging to the deleted chat
    activeControllersRef.current[chatId]?.abort();
    delete activeControllersRef.current[chatId];
    inFlightChatIdsRef.current.delete(chatId);

    setLoadingByChatId((prev) => {
      const next = { ...prev };
      delete next[chatId];
      return next;
    });
    setErrorsByChatId((prev) => {
      const next = { ...prev };
      delete next[chatId];
      return next;
    });
    setDraftsByChatId((prev) => {
      const next = { ...prev };
      delete next[chatId];
      return next;
    });

    setChats((prev) => {
      const remaining = prev.filter((chat) => chat.id !== chatId);
      if (remaining.length === 0) {
        const freshChat = createNewChat();
        setActiveChatId(freshChat.id);
        return [freshChat];
      }
      if (chatId === activeChatId) {
        setActiveChatId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleComposerChange = (value: string) => {
    const chatId = activeChat.id;
    setDraftsByChatId((prev) => ({ ...prev, [chatId]: value }));
  };

  const handleComposerSubmit = (trimmedQuestion: string) => {
    const chatId = activeChat.id;
    setDraftsByChatId((prev) => ({ ...prev, [chatId]: '' }));
    void executeQuestion(chatId, trimmedQuestion, {
      appendUserMessage: true,
    });
  };

  const handleSampleSelect = (sample: string) => {
    const chatId = activeChat.id;
    if (loadingByChatId[chatId]) return;
    void executeQuestion(chatId, sample, {
      appendUserMessage: true,
    });
  };

  const handleRetry = (targetChatId: string, question: string) => {
    void executeQuestion(targetChatId, question, {
      appendUserMessage: false,
    });
  };

  const handleToggleMessageContext = useCallback(
    (targetChatId: string, messageId: string) => {
      setChats((prev) =>
        prev.map((chat) => {
          if (chat.id !== targetChatId) return chat;
          return {
            ...chat,
            messages: chat.messages.map((msg) =>
              msg.id === messageId
                ? { ...msg, showContext: !msg.showContext }
                : msg
            ),
          };
        })
      );
    },
    []
  );

  const handleClearChat = () => {
    const chatId = activeChat.id;
    if (loadingByChatId[chatId]) return;

    setErrorsByChatId((prev) => ({ ...prev, [chatId]: null }));
    setChats((prev) =>
      prev.map((chat) =>
        chat.id === chatId
          ? {
              ...chat,
              title: DEFAULT_CHAT_TITLE,
              messages: [],
              updatedAt: Date.now(),
            }
          : chat
      )
    );
  };

  return (
    <div className="relative flex h-dvh overflow-hidden bg-[#05080c] text-slate-100">
      {/* Subtle atmospheric black + turquoise glow backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-cyan-500/[0.08] blur-[120px]" />
        <div className="absolute bottom-[-160px] right-[-120px] h-[360px] w-[520px] rounded-full bg-teal-500/[0.06] blur-[130px]" />
      </div>

      <ChatSidebar
        chats={chats}
        activeChatId={activeChat.id}
        loadingByChatId={loadingByChatId}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
      />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          healthStatus={healthStatus}
          onRefreshHealth={() => void runHealthCheck()}
          hasMessages={activeChat.messages.length > 0}
          isLoading={isActiveChatLoading}
          onClearChat={handleClearChat}
          onOpenSidebar={() => setMobileSidebarOpen(true)}
        />

        <main className="relative z-10 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto flex min-h-full max-w-4xl flex-col">
            {activeChat.messages.length === 0 &&
            !isActiveChatLoading &&
            !activeChatError ? (
              <EmptyState
                onSelectPrompt={handleSampleSelect}
                isLoading={isActiveChatLoading}
              />
            ) : (
              <div className="flex flex-col gap-5 pb-4">
                {activeChat.messages.map((msg) => (
                  <MessageItem
                    key={msg.id}
                    message={msg}
                    onToggleContext={(messageId) =>
                      handleToggleMessageContext(activeChat.id, messageId)
                    }
                  />
                ))}
                {isActiveChatLoading && <LoadingMessage />}
                {!isActiveChatLoading && activeChatError && (
                  <ErrorCard
                    error={activeChatError}
                    isLoading={isActiveChatLoading}
                    onRetry={(q) => handleRetry(activeChat.id, q)}
                  />
                )}
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>
        </main>

        <div className="relative z-10">
          <ChatComposer
            value={currentInput}
            onChange={handleComposerChange}
            isLoading={isActiveChatLoading}
            onSubmit={handleComposerSubmit}
          />
        </div>
      </div>
    </div>
  );
}
