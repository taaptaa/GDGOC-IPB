import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquare, Send, Trash2, X } from 'lucide-react';
import type { CartItem, RoleId, WorkspaceData } from '../types';
import {
  buildWelcomeMessage,
  clearRoleChatHistory,
  generateAssistantReply,
  getRoleAttentionCount,
  getRoleQuickPrompts,
  loadRoleChatHistory,
  makeChatMessage,
  saveRoleChatHistory,
  type AssistantContext,
  type ChatMessage,
} from '../lib/assistantEngine';
import { useLanguage } from '../lib/i18n';
import { SPRING_SNAPPY } from './MotionPrimitives';

interface RoleAssistantWidgetProps {
  role: RoleId;
  businessName: string;
  data: WorkspaceData;
  cart: CartItem[];
  isOffline: boolean;
  pendingSyncCount: number;
  resetSignal?: number;
}

export function RoleAssistantWidget({
  role,
  businessName,
  data,
  cart,
  isOffline,
  pendingSyncCount,
  resetSignal = 0,
}: RoleAssistantWidgetProps) {
  const { lang, t, roleText } = useLanguage();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const replyTimerRef = useRef<number | null>(null);

  const ctx = useMemo<AssistantContext>(
    () => ({
      role,
      businessName,
      lang,
      data,
      cart,
      isOffline,
      pendingSyncCount,
    }),
    [role, businessName, lang, data, cart, isOffline, pendingSyncCount]
  );

  // Keep a ref to latest ctx so delayed simulated reply reads freshest data.
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;

  const attentionCount = useMemo(() => getRoleAttentionCount(ctx), [ctx]);
  const quickPrompts = useMemo(() => getRoleQuickPrompts(role, lang), [role, lang]);

  // Load separate chat history whenever the active role changes or simulation data resets.
  useEffect(() => {
    if (replyTimerRef.current) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setTyping(false);
    const saved = loadRoleChatHistory(role);
    if (saved.length > 0) {
      setMessages(saved);
    } else {
      setMessages([buildWelcomeMessage(ctxRef.current)]);
    }
  }, [role, resetSignal]);

  // If the user switches language and only the welcome message exists, refresh welcome text.
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].sender === 'assistant' && prev[0].id.startsWith('welcome-')) {
        return [buildWelcomeMessage(ctxRef.current)];
      }
      return prev;
    });
  }, [lang]);

  // Close panel on Escape key.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Scroll to newest message & focus input when opening.
  useEffect(() => {
    if (!open) return;
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [open, messages, typing]);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 140);
    return () => window.clearTimeout(id);
  }, [open]);

  // Cleanup timer on unmount.
  useEffect(() => {
    return () => {
      if (replyTimerRef.current) window.clearTimeout(replyTimerRef.current);
    };
  }, []);

  const sendQuery = (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || typing) return;

    const userMsg = makeChatMessage('user', clean, lang, 'u');
    const nextWithUser = [...messages, userMsg];
    setMessages(nextWithUser);
    saveRoleChatHistory(role, nextWithUser);
    setInput('');
    setTyping(true);

    replyTimerRef.current = window.setTimeout(() => {
      const replyText = generateAssistantReply(clean, ctxRef.current);
      const assistantMsg = makeChatMessage('assistant', replyText, ctxRef.current.lang, 'a');
      setMessages((curr) => {
        const updated = [...curr, assistantMsg];
        saveRoleChatHistory(role, updated);
        return updated;
      });
      setTyping(false);
      replyTimerRef.current = null;
    }, 240);
  };

  const handleClearHistory = () => {
    if (replyTimerRef.current) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setTyping(false);
    clearRoleChatHistory(role);
    setMessages([buildWelcomeMessage(ctxRef.current)]);
  };

  const meta = roleText(role);

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 no-print flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label={t(`Asisten ${meta.title}`, `${meta.title} Assistant`)}
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={SPRING_SNAPPY}
            className="w-[calc(100vw-2rem)] sm:w-[392px] h-[min(560px,calc(100dvh-6.25rem))] rounded-3xl border border-slate-900/12 dark:border-white/18 bg-white/95 dark:bg-[#161824]/92 backdrop-blur-2xl shadow-[0_24px_64px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.58)] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <header className="flex items-center justify-between gap-3 border-b border-slate-900/10 dark:border-white/10 px-4 py-3.5 shrink-0">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {t(`Asisten ${meta.shortLabel}`, `${meta.shortLabel} Assistant`)}
                </h2>
                <p className="text-[11px] text-[var(--ink-muted)] truncate">
                  {meta.title} · {t('Simulasi Lokal', 'Local Simulation')}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleClearHistory}
                  title={t('Hapus riwayat chat asisten', 'Clear assistant chat history')}
                  aria-label={t('Hapus riwayat chat asisten', 'Clear assistant chat history')}
                  className="flex h-11 w-11 lg:h-9 lg:w-9 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-slate-900/[0.06] dark:hover:bg-white/10 hover:text-rose-600 dark:hover:text-[#FB7185] transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  title={t('Tutup panel asisten', 'Close assistant panel')}
                  aria-label={t('Tutup panel asisten', 'Close assistant panel')}
                  className="flex h-11 w-11 lg:h-9 lg:w-9 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-slate-900/[0.06] dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Message History */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-3">
              {messages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line tabular-nums ${
                        isUser
                          ? 'bg-[#E85D2A] text-white font-medium rounded-br-md'
                          : 'bg-slate-100 border border-slate-900/8 text-slate-900 dark:bg-white/[0.08] dark:border-white/10 dark:text-[#EEF3FA] rounded-bl-md'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="mt-1 px-1 text-[10px] text-[var(--ink-muted)] tabular-nums">
                      {isUser ? t('Anda', 'You') : t('Asisten', 'Assistant')} · {msg.timestamp}
                    </span>
                  </div>
                );
              })}

              {typing && (
                <div className="flex flex-col items-start">
                  <div className="rounded-2xl rounded-bl-md bg-slate-100 border border-slate-900/8 dark:bg-white/[0.08] dark:border-white/10 px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
                    {t('Membaca data aktif…', 'Checking live data…')}
                  </div>
                </div>
              )}
              <div ref={listEndRef} />
            </div>

            {/* Quick Prompts + Free-text Input */}
            <div className="border-t border-slate-900/10 dark:border-white/10 bg-slate-50/90 dark:bg-[#11131D]/70 px-3.5 py-3 space-y-2.5 shrink-0">
              <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={typing}
                    onClick={() => sendQuery(prompt)}
                    className="shrink-0 whitespace-nowrap rounded-lg border border-slate-900/12 bg-white px-3 py-1.5 min-h-[44px] lg:min-h-0 text-[11px] font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-white/14 dark:bg-white/[0.08] dark:text-[#E2E8F0] dark:hover:bg-white/[0.16] dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendQuery(input);
                }}
                className="flex items-center gap-2"
              >
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={280}
                  placeholder={t(
                    'Tanya kondisi stok, Omzet, PO, promo…',
                    'Ask about stock, Omzet, PO, promos…'
                  )}
                  className="glass-input flex-1 min-w-0 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-[var(--ink-muted)] outline-none"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || typing}
                  aria-label={t('Kirim pertanyaan ke asisten', 'Send question to assistant')}
                  className="btn-coral flex h-11 w-11 lg:h-10 lg:w-10 shrink-0 items-center justify-center rounded-xl cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={t(`Buka asisten ${meta.title}`, `Open ${meta.title} assistant`)}
        className="relative flex min-h-[48px] items-center gap-2.5 rounded-full border border-slate-900/14 bg-white/95 text-slate-900 shadow-[0_12px_30px_rgba(15,23,42,0.16)] hover:bg-slate-50 dark:border-white/24 dark:bg-[#1C1F2E]/92 backdrop-blur-xl px-4 py-2.5 dark:text-white dark:shadow-[0_14px_34px_rgba(0,0,0,0.5)] dark:hover:bg-[#25293C] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
      >
        {open ? (
          <X className="h-5 w-5 shrink-0" />
        ) : (
          <MessageSquare className="h-5 w-5 shrink-0 text-[#D97706] dark:text-[#F4A261]" />
        )}
        <span className="hidden sm:inline text-xs font-bold">
          {open ? t('Tutup Asisten', 'Close Assistant') : t(`Tanya Asisten`, `Ask Assistant`)}
        </span>
        {!open && attentionCount > 0 && (
          <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#E85D2A] px-1.5 text-[10px] font-bold text-white tabular-nums">
            {attentionCount > 99 ? '99+' : attentionCount}
          </span>
        )}
      </button>
    </div>
  );
}
