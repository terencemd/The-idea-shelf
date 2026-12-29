import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  Send,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import type { User } from '../lib/firebase';

export type CopilotAppId =
  | 'medledger'
  | 'shiftcraft'
  | 'qbank'
  | 'payroll-pro'
  | 'rentfolio'
  | 'stats-pro';

export interface CopilotProposedChange {
  id: string;
  kind: string;
  label: string;
  summary: string;
  payload: Record<string, unknown>;
}

interface CopilotMessage {
  role: 'user' | 'assistant';
  content: string;
  proposedChanges?: CopilotProposedChange[];
  toolCallsUsed?: string[];
  accessRequired?: boolean;
}

interface AppCopilotDrawerProps {
  appId: CopilotAppId;
  title: string;
  subtitle: string;
  user: User | null;
  quickPrompts: string[];
  getWorkspaceState: () => Record<string, unknown>;
  onApplyProposedChange?: (change: CopilotProposedChange) => void | Promise<void>;
  onRequestUnlock?: (reason?: string) => void;
}

export function AppCopilotDrawer({
  appId,
  title,
  subtitle,
  user,
  quickPrompts,
  getWorkspaceState,
  onApplyProposedChange,
  onRequestUnlock,
}: AppCopilotDrawerProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(() => new Set());
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      role: 'assistant',
      content: `Hi! I'm your ${title}. I read your active workspace snapshot on demand (never stored permanently on the server) and compute verified results using built-in engines. Ask a question or pick a quick action below.`,
    },
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, busy]);

  const sendPrompt = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || busy) return;
    setInput('');
    const nextHistory: CopilotMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextHistory);
    setBusy(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (user) {
        try {
          const token = await user.getIdToken();
          if (token) headers.Authorization = `Bearer ${token}`;
        } catch {
          // Continue with guest trial check if token fetch fails
        }
      }

      const res = await fetch(`/api/agents/copilot/${encodeURIComponent(appId)}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          workspaceState: getWorkspaceState(),
        }),
      });
      const data = await res.json();

      if (res.status === 402) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content:
              data.message ||
              'Your free trial uses are exhausted. Unlock the full license or add credits to continue using Copilot.',
            accessRequired: true,
          },
        ]);
        return;
      }

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: data.message || data.error || 'Copilot could not complete that request right now.',
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply || 'Done.',
          proposedChanges: Array.isArray(data.proposedChanges) ? data.proposedChanges : undefined,
          toolCallsUsed: Array.isArray(data.toolCallsUsed) ? data.toolCallsUsed : undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Connection issue reaching Copilot. Please try again in a moment.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const handleApply = async (change: CopilotProposedChange) => {
    if (appliedIds.has(change.id)) return;
    if (change.kind === 'copy_tenant_notice' && typeof change.payload.body === 'string') {
      const fullText = `${typeof change.payload.subject === 'string' ? `Subject: ${change.payload.subject}\n\n` : ''}${change.payload.body}`;
      try {
        await navigator.clipboard.writeText(fullText);
      } catch {
        // Clipboard fallback handled cleanly
      }
    }
    if (onApplyProposedChange) {
      await onApplyProposedChange(change);
    }
    setAppliedIds((prev) => {
      const next = new Set(prev);
      next.add(change.id);
      return next;
    });
  };

  return (
    <>
      {/* Floating Copilot Launcher (bottom-left to avoid overlapping ShelfAssistant on bottom-right) */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 left-5 z-40 inline-flex h-11 items-center gap-2 rounded-full border border-[#5146D8]/30 bg-[#17243B] px-4 text-[13px] font-semibold text-white shadow-[0_10px_28px_rgba(23,36,59,0.28)] transition-transform hover:-translate-y-0.5 hover:bg-[#1F314F] dark:border-[#A7A2FF]/40 dark:bg-[#5146D8] no-print"
        aria-label={`Open ${title}`}
      >
        <Sparkles className="h-4 w-4 text-[#E9A84A] dark:text-white" />
        <span>{title}</span>
      </button>

      {/* Slide-Over Copilot Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#17243B]/35 backdrop-blur-[2px] dark:bg-black/60 no-print"
          onClick={() => setOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-[430px] flex-col border-l border-[#E8E9F0] bg-[#FFFFFF] shadow-2xl dark:border-[#353842] dark:bg-[#1C1E24]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#E8E9F0] px-5 py-4 dark:border-[#353842]">
              <div>
                <p className="flex items-center gap-2 text-[15px] font-semibold text-[#17243B] dark:text-white">
                  <Sparkles className="h-4 w-4 text-[#5146D8] dark:text-[#A7A2FF]" />
                  {title}
                </p>
                <p className="mt-0.5 text-[11px] text-[#62677A] dark:text-[#B8BDCA]">{subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-[#62677A] hover:bg-[#F3F4F8] dark:text-[#B8BDCA] dark:hover:bg-[#292C33]"
                aria-label="Close copilot drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAFAFC] p-4 text-[13px] dark:bg-[#14161B]">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={m.role === 'user' ? 'flex flex-col items-end' : 'flex flex-col items-start gap-2'}
                >
                  <div
                    className={`max-w-[92%] rounded-[14px] px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-[#5146D8] text-white dark:bg-[#A7A2FF] dark:text-[#17181C]'
                        : 'border border-[#E8E9F0] bg-[#FFFFFF] text-[#202339] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]'
                    }`}
                  >
                    {m.content}
                  </div>

                  {m.accessRequired && onRequestUnlock && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onRequestUnlock(`Unlock ${title} with a full license.`);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#147D78] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Unlock Full License
                    </button>
                  )}

                  {/* Previewable Proposed Changes requiring explicit user click */}
                  {m.role === 'assistant' && m.proposedChanges && m.proposedChanges.length > 0 && (
                    <div className="w-full space-y-2">
                      {m.proposedChanges.map((change) => {
                        const isApplied = appliedIds.has(change.id);
                        return (
                          <div
                            key={change.id}
                            className="rounded-xl border border-[#5146D8]/25 bg-[#F7F6FF] p-3 text-xs dark:border-[#A7A2FF]/30 dark:bg-[#26253A]"
                          >
                            <p className="font-semibold text-[#17243B] dark:text-white">{change.label}</p>
                            <p className="mt-0.5 text-[11px] text-[#62677A] dark:text-[#C4C8D4]">{change.summary}</p>
                            <button
                              type="button"
                              disabled={isApplied}
                              onClick={() => handleApply(change)}
                              className={`mt-2 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                                isApplied
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-[#5146D8] text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]'
                              }`}
                            >
                              {isApplied ? (
                                <>
                                  <Check className="h-3.5 w-3.5" />
                                  {change.kind === 'copy_tenant_notice' ? 'Copied Draft' : 'Applied to Workspace'}
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {change.kind === 'copy_tenant_notice' ? 'Copy Draft Notice' : 'Apply to Workspace'}
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {m.role === 'assistant' && m.toolCallsUsed && m.toolCallsUsed.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 text-[10px] text-[#62677A] dark:text-[#9CA3B5]">
                      <Wrench className="h-3 w-3" />
                      {Array.from(new Set(m.toolCallsUsed))
                        .filter((t) => t !== 'load_skill')
                        .map((t) => (
                          <span
                            key={t}
                            className="rounded bg-[#F3F4F8] px-1.5 py-0.5 font-mono dark:bg-[#292C33]"
                          >
                            {t}
                          </span>
                        ))}
                    </div>
                  )}
                </div>
              ))}

              {busy && (
                <div className="inline-flex items-center gap-2 rounded-full border border-[#E8E9F0] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#62677A] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#B8BDCA]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#5146D8] dark:text-[#A7A2FF]" />
                  <span>Analyzing active workspace…</span>
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Quick Prompts */}
            {messages.length <= 2 && quickPrompts.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-t border-[#E8E9F0] bg-[#FFFFFF] px-4 py-2.5 dark:border-[#353842] dark:bg-[#1C1E24]">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendPrompt(prompt)}
                    className="rounded-lg border border-[#E8E9F0] bg-[#FAFAFC] px-2.5 py-1 text-[11px] font-medium text-[#475467] hover:border-[#5146D8]/40 hover:text-[#17243B] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#C4C8D4] dark:hover:text-white"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendPrompt(input);
              }}
              className="flex items-center gap-2 border-t border-[#E8E9F0] bg-[#FFFFFF] p-3.5 dark:border-[#353842] dark:bg-[#1C1E24]"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Copilot about this workspace…"
                className="h-10 min-w-0 flex-1 rounded-xl border border-[#E8E9F0] bg-[#FAFAFC] px-3 text-[13px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#5146D8] text-white hover:bg-[#4237C4] disabled:opacity-50 dark:bg-[#A7A2FF] dark:text-[#17181C]"
                aria-label="Send copilot message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
