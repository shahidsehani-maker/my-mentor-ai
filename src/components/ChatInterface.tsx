import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Menu,
  MessageSquarePlus,
  RotateCcw,
  Send,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  DetailLevel,
  MATH_SUBJECTS,
  MATH_SYMBOL_SNIPPETS,
  MathSubjectId,
} from '../data/mathTopics';
import { MathContent } from './MathContent';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  error?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  subject: MathSubjectId;
  detailLevel: DetailLevel;
  messages: ChatMessage[];
  updatedAt: number;
}

interface ChatInterfaceProps {
  initialSubject: MathSubjectId;
  pendingPrompt: string | null;
  onPendingPromptConsumed: () => void;
  onBackToWelcome: () => void;
}

const STORAGE_KEY = 'math-mentor-sessions-v1';

function createEmptySession(subject: MathSubjectId = 'general'): ChatSession {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    title: 'New Study Session',
    subject,
    detailLevel: 'guided',
    messages: [],
    updatedAt: Date.now(),
  };
}

function deriveTitle(text: string): string {
  const cleaned = text.replace(/\$+/g, '').replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 42) return cleaned || 'Math Question';
  return `${cleaned.slice(0, 42)}…`;
}

function loadStoredSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is ChatSession =>
        typeof s === 'object' &&
        s !== null &&
        typeof s.id === 'string' &&
        Array.isArray(s.messages),
    );
  } catch {
    return [];
  }
}

export function ChatInterface({
  initialSubject,
  pendingPrompt,
  onPendingPromptConsumed,
  onBackToWelcome,
}: ChatInterfaceProps) {
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const stored = loadStoredSessions();
    if (pendingPrompt) {
      return [createEmptySession(initialSubject), ...stored.filter((s) => s.messages.length > 0)];
    }
    if (stored.length > 0) {
      const first = stored[0];
      if (first.messages.length === 0) {
        return [{ ...first, subject: initialSubject }, ...stored.slice(1)];
      }
      if (initialSubject !== 'general' && first.subject !== initialSubject) {
        return [createEmptySession(initialSubject), ...stored];
      }
      return stored;
    }
    return [createEmptySession(initialSubject)];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => sessions[0].id);
  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [showSymbolBar, setShowSymbolBar] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const consumedPromptRef = useRef<string | null>(null);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? sessions[0] ?? createEmptySession(initialSubject);

  const activeSubjectDef =
    MATH_SUBJECTS.find((s) => s.id === activeSession.subject) ?? MATH_SUBJECTS[0];

  // Persist sessions to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, 20)));
    } catch {
      // Ignore storage quota errors
    }
  }, [sessions]);

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession.messages.length, isStreaming]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [inputValue]);

  const updateSession = (sessionId: string, updater: (prev: ChatSession) => ChatSession) => {
    setSessions((prev) => prev.map((s) => (s.id === sessionId ? updater(s) : s)));
  };

  const sendMessage = async (rawText: string, targetSessionId?: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isStreaming) return;

    const sessionId = targetSessionId ?? activeSession.id;
    const targetSession = sessions.find((s) => s.id === sessionId) ?? activeSession;

    const userMsg: ChatMessage = {
      id: `${Date.now()}-user`,
      role: 'user',
      content: trimmed,
      createdAt: Date.now(),
    };

    const assistantMsgId = `${Date.now()}-assistant`;
    const assistantPlaceholder: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
    };

    const historyForRequest = [...targetSession.messages.filter((m) => !m.error && m.content.trim()), userMsg].map(
      (m) => ({
        role: m.role,
        content: m.content,
      }),
    );

    updateSession(sessionId, (prev) => ({
      ...prev,
      title: prev.messages.length === 0 ? deriveTitle(trimmed) : prev.title,
      updatedAt: Date.now(),
      messages: [...prev.messages, userMsg, assistantPlaceholder],
    }));

    setInputValue('');
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyForRequest,
          subject: targetSession.subject,
          detailLevel: targetSession.detailLevel,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errorMessage = `Request failed (${response.status}).`;
        try {
          const errorJson = (await response.json()) as { error?: string };
          if (errorJson?.error) errorMessage = errorJson.error;
        } catch {
          // Use fallback message
        }
        throw new Error(errorMessage);
      }

      if (!response.body) {
        throw new Error('Streaming response body was unavailable.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const event of events) {
          const line = event
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;

          const jsonText = line.slice(6).trim();
          if (!jsonText) continue;

          let parsed: { text?: string; done?: boolean; error?: string };
          try {
            parsed = JSON.parse(jsonText) as { text?: string; done?: boolean; error?: string };
          } catch {
            continue;
          }

          if (parsed.error) {
            throw new Error(parsed.error);
          }

          if (parsed.text) {
            updateSession(sessionId, (prev) => ({
              ...prev,
              updatedAt: Date.now(),
              messages: prev.messages.map((m) =>
                m.id === assistantMsgId ? { ...m, content: m.content + parsed.text } : m,
              ),
            }));
          }
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        updateSession(sessionId, (prev) => ({
          ...prev,
          messages: prev.messages.map((m) =>
            m.id === assistantMsgId && m.content.trim().length === 0
              ? { ...m, content: '*Response stopped.*' }
              : m,
          ),
        }));
      } else {
        const message =
          err instanceof Error ? err.message : 'Unable to reach Math Mentor AI. Please try again.';
        updateSession(sessionId, (prev) => ({
          ...prev,
          messages: prev.messages.map((m) =>
            m.id === assistantMsgId ? { ...m, error: message } : m,
          ),
        }));
      }
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
    }
  };

  // Auto-submit pending prompt if launched from a Welcome page sample problem
  useEffect(() => {
    if (pendingPrompt && consumedPromptRef.current !== pendingPrompt) {
      consumedPromptRef.current = pendingPrompt;
      const freshSession = createEmptySession(initialSubject);
      setSessions((prev) => {
        const withoutEmptyDuplicate = prev.filter((s) => s.messages.length > 0);
        return [freshSession, ...withoutEmptyDuplicate];
      });
      setActiveSessionId(freshSession.id);
      onPendingPromptConsumed();
      // Trigger send on next microtask after state updates
      setTimeout(() => {
        void sendMessage(pendingPrompt, freshSession.id);
      }, 40);
    }
  }, [pendingPrompt, initialSubject, onPendingPromptConsumed]);

  const handleNewChat = (subjectOverride?: MathSubjectId) => {
    if (isStreaming) {
      abortControllerRef.current?.abort();
    }
    const next = createEmptySession(subjectOverride ?? activeSession.subject);
    setSessions((prev) => [next, ...prev]);
    setActiveSessionId(next.id);
    setMobileDrawerOpen(false);
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const handleDeleteSession = (sessionId: string) => {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== sessionId);
      if (remaining.length === 0) {
        const fallback = createEmptySession(activeSession.subject);
        setActiveSessionId(fallback.id);
        return [fallback];
      }
      if (activeSessionId === sessionId) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleSubjectChange = (subject: MathSubjectId) => {
    updateSession(activeSession.id, (prev) => ({
      ...prev,
      subject,
      updatedAt: Date.now(),
    }));
    setMobileDrawerOpen(false);
  };

  const handleDetailLevelChange = (level: DetailLevel) => {
    updateSession(activeSession.id, (prev) => ({
      ...prev,
      detailLevel: level,
      updatedAt: Date.now(),
    }));
  };

  const handleRetryLast = (failedAssistantId: string) => {
    const idx = activeSession.messages.findIndex((m) => m.id === failedAssistantId);
    if (idx <= 0) return;
    const prevUserMessage = activeSession.messages[idx - 1];
    if (!prevUserMessage || prevUserMessage.role !== 'user') return;

    updateSession(activeSession.id, (prev) => ({
      ...prev,
      messages: prev.messages.slice(0, idx - 1),
    }));

    setTimeout(() => {
      void sendMessage(prevUserMessage.content, activeSession.id);
    }, 20);
  };

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessageId(id);
      setTimeout(() => setCopiedMessageId(null), 1800);
    } catch {
      // Clipboard blocked in some iframe contexts; fail gracefully
    }
  };

  const handleInsertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setInputValue((prev) => `${prev}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? inputValue.length;
    const end = el.selectionEnd ?? inputValue.length;
    const needsDollars = !inputValue.includes('$');
    const insertion = needsDollars ? `$${snippet}$` : snippet;
    const updated = inputValue.slice(0, start) + insertion + inputValue.slice(end);
    setInputValue(updated);

    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = needsDollars ? start + insertion.length - 1 : start + insertion.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(inputValue);
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToWelcome}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 min-h-[40px] px-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Welcome Page
        </button>
        <button
          type="button"
          onClick={() => handleNewChat()}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
          New Chat
        </button>
      </div>

      {/* Subject Focus Selector */}
      <div className="p-4 border-b border-slate-200">
        <p className="text-xs font-medium text-slate-500 mb-2.5">Subject Focus</p>
        <div className="flex flex-col gap-1">
          {MATH_SUBJECTS.map((subject) => {
            const isActive = activeSession.subject === subject.id;
            return (
              <button
                key={subject.id}
                type="button"
                onClick={() => handleSubjectChange(subject.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors min-h-[40px] flex items-center justify-between gap-2 cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 text-blue-800 border border-blue-200'
                    : 'text-slate-700 hover:bg-slate-50 border border-transparent'
                }`}
              >
                <span className="truncate">{subject.shortTitle}</span>
                {isActive && (
                  <span className="text-xs text-blue-700 shrink-0">Active</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Study Sessions */}
      <div className="flex-1 overflow-y-auto p-4">
        <p className="text-xs font-medium text-slate-500 mb-2.5">Study Sessions</p>
        <div className="flex flex-col gap-1.5">
          {sessions.map((session) => {
            const isSelected = session.id === activeSession.id;
            return (
              <div
                key={session.id}
                className={`group flex items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors ${
                  isSelected
                    ? 'bg-slate-100 border-slate-300 text-slate-900'
                    : 'bg-white border-transparent hover:bg-slate-50 text-slate-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveSessionId(session.id);
                    setMobileDrawerOpen(false);
                  }}
                  className="flex-1 text-left min-w-0 py-1 cursor-pointer"
                >
                  <p className="text-sm font-medium truncate">{session.title}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {MATH_SUBJECTS.find((s) => s.id === session.subject)?.shortTitle ?? 'Math'} ·{' '}
                    {session.messages.filter((m) => m.role === 'user').length} questions
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteSession(session.id)}
                  aria-label={`Delete session ${session.title}`}
                  className="p-2 text-slate-400 hover:text-red-600 rounded-md transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-dvh flex bg-slate-50 text-slate-900 overflow-hidden">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-72 xl:w-80 shrink-0 h-full">{sidebarContent}</aside>

      {/* Mobile Drawer Overlay */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-80 max-w-[85vw] h-full bg-white z-10 flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <span className="font-[family-name:var(--font-display)] text-base font-semibold text-slate-900">
                Math Mentor AI
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close menu"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{sidebarContent}</div>
          </div>
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Compact Workspace Header */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open subjects and sessions menu"
              className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onBackToWelcome}
                  className="font-[family-name:var(--font-display)] text-base sm:text-lg font-semibold text-slate-900 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Math Mentor AI
                </button>
                <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="text-sm text-slate-600 truncate hidden sm:inline">
                  {activeSubjectDef.title}
                </span>
              </div>
            </div>
          </div>

          {/* Detail Level Segmented Control */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Explanation detail level"
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              <button
                type="button"
                onClick={() => handleDetailLevelChange('guided')}
                className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeSession.detailLevel === 'guided'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Guided Steps
              </button>
              <button
                type="button"
                onClick={() => handleDetailLevelChange('concise')}
                className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeSession.detailLevel === 'concise'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Concise Check
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Message Thread */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
          <div className="max-w-3xl mx-auto">
            {activeSession.messages.length === 0 ? (
              <div className="py-6 sm:py-10">
                <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-6">
                  <p className="text-xs font-medium text-blue-700 mb-2">
                    {activeSubjectDef.title}
                  </p>
                  <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-semibold text-slate-900 mb-3">
                    What math problem are we working on today?
                  </h1>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">
                    Ask a question in plain English, paste an equation, or share your attempted
                    steps. I will explain every rule clearly and display all equations cleanly.
                  </p>

                  <p className="text-xs font-medium text-slate-500 mb-3">
                    Try a question in {activeSubjectDef.shortTitle}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeSubjectDef.samplePrompts.map((sample) => (
                      <button
                        key={sample.label}
                        type="button"
                        onClick={() => void sendMessage(sample.prompt)}
                        className="text-left p-4 bg-slate-50 hover:bg-blue-50/60 border border-slate-200 hover:border-blue-300 rounded-xl transition-colors cursor-pointer"
                      >
                        <p className="text-xs font-semibold text-blue-700 mb-1.5">
                          {sample.label}
                        </p>
                        <div className="text-sm text-slate-800 pointer-events-none">
                          <MathContent content={sample.prompt} />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-6 pb-4">
                {activeSession.messages.map((message, index) => {
                  const isUser = message.role === 'user';
                  const isLastAssistant =
                    !isUser && index === activeSession.messages.length - 1;

                  if (isUser) {
                    return (
                      <div key={message.id} className="flex justify-end">
                        <div className="max-w-[88%] sm:max-w-[78%] bg-slate-900 text-white rounded-xl px-4 py-3 sm:px-5 sm:py-3.5">
                          <div className="text-[15px] leading-relaxed [&_.math-prose_p]:text-white [&_.math-prose_strong]:text-white [&_.katex]:text-white">
                            <MathContent content={message.content} />
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={message.id} className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-4 px-1">
                        <span className="text-xs font-semibold text-slate-700">
                          Math Mentor AI
                        </span>
                        <span className="text-xs text-slate-500">
                          {activeSubjectDef.shortTitle} ·{' '}
                          {activeSession.detailLevel === 'guided'
                            ? 'Guided Steps'
                            : 'Concise Check'}
                        </span>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
                        {message.error ? (
                          <div className="flex flex-col gap-3">
                            <div className="flex items-start gap-2.5 text-red-700">
                              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                              <div className="text-sm leading-relaxed">
                                <p className="font-semibold">Unable to complete response</p>
                                <p className="text-red-600 mt-1">{message.error}</p>
                              </div>
                            </div>
                            <div>
                              <button
                                type="button"
                                onClick={() => handleRetryLast(message.id)}
                                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                Retry Question
                              </button>
                            </div>
                          </div>
                        ) : message.content.length === 0 && isStreaming && isLastAssistant ? (
                          <div className="flex items-center gap-2 text-sm text-slate-500 py-1">
                            <span>Working through the steps...</span>
                          </div>
                        ) : (
                          <>
                            <MathContent content={message.content} />

                            {!isStreaming && message.content.trim().length > 0 && (
                              <div className="mt-5 pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleCopyMessage(message.id, message.content)}
                                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  {copiedMessageId === message.id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                      Copy Solution
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void sendMessage(
                                      'Can you explain that again in even simpler English, focusing on the intuition behind each step?',
                                    )
                                  }
                                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 bg-blue-50/70 hover:bg-blue-50 border border-blue-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  Explain Simpler
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </div>

        {/* Bottom Composer */}
        <div className="bg-white border-t border-slate-200 px-4 sm:px-6 py-3 sm:py-4 shrink-0">
          <div className="max-w-3xl mx-auto">
            {showSymbolBar && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5 mb-1">
                <span className="text-xs text-slate-500 mr-1 whitespace-nowrap shrink-0">
                  Math symbols:
                </span>
                {MATH_SYMBOL_SNIPPETS.map((snippet) => (
                  <button
                    key={snippet.title}
                    type="button"
                    title={`Insert ${snippet.title}`}
                    onClick={() => handleInsertSnippet(snippet.insert)}
                    className="px-2.5 py-1 text-xs font-mono font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[32px]"
                  >
                    {snippet.label}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex items-end gap-2 sm:gap-3">
              <div className="flex-1 bg-slate-50 border border-slate-200 focus-within:border-blue-600 focus-within:bg-white rounded-xl px-3.5 py-2.5 transition-colors">
                <label htmlFor="math-question-input" className="sr-only">
                  Ask a mathematics question
                </label>
                <textarea
                  id="math-question-input"
                  ref={textareaRef}
                  rows={1}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask any algebra, calculus, linear algebra, or statistics question..."
                  className="w-full bg-transparent text-sm sm:text-[15px] text-slate-900 placeholder:text-slate-400 resize-none focus:outline-none max-h-40"
                />
                <div className="flex items-center justify-between gap-2 pt-1.5 mt-1 border-t border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => setShowSymbolBar((prev) => !prev)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {showSymbolBar ? 'Hide Math Bar' : 'Show Math Bar'}
                  </button>
                  <span className="text-[11px] text-slate-400 hidden sm:inline">
                    Wrap equations in $...$ or type naturally · Enter to send
                  </span>
                </div>
              </div>

              {isStreaming ? (
                <button
                  type="button"
                  onClick={() => abortControllerRef.current?.abort()}
                  aria-label="Stop generating response"
                  className="min-w-[44px] min-h-[44px] px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl inline-flex items-center justify-center gap-2 text-sm font-medium transition-colors cursor-pointer shrink-0"
                >
                  <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span className="hidden sm:inline">Stop</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={inputValue.trim().length === 0}
                  aria-label="Send question"
                  className="min-w-[44px] min-h-[44px] px-4 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl inline-flex items-center justify-center gap-2 text-sm font-medium transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Solve</span>
                </button>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
