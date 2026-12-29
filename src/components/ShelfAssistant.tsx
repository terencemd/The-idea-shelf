import { useState, useRef, useEffect } from 'react';
import { ArrowRight, Loader2, MessageSquare, Send, Sparkles, X } from 'lucide-react';
import type { User } from '../lib/firebase';

export interface AssistantAction {
  type: 'open_tool' | 'open_product' | 'open_myshelf' | 'apply_draft';
  label: string;
  payload: Record<string, unknown>;
}

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
  actions?: AssistantAction[];
  toolCallsUsed?: string[];
}

interface ShelfAssistantProps {
  currentContext: string;
  user?: User | null;
  onOpenToolById?: (toolId: string) => void;
  onOpenProductById?: (productId: string) => void;
  onOpenMyShelf?: () => void;
}

const SUGGESTIONS = [
  'Find a tool',
  'Compute 13th month pay',
  'Check my credits',
  'Check my orders',
  'Report a problem',
];

function inferStatusText(message: string): string {
  const lower = message.toLowerCase();
  if (/\b(order|download|credit|balance|license|account|my shelf)\b/.test(lower)) {
    return 'Checking your account & orders…';
  }
  if (/\b(13th|salary|sahod|sweldo|tax|sss|philhealth|convert|usd|php|kuryente|aircon|watt|compute|calculate|kwenta)\b/.test(lower)) {
    return 'Running verified calculation…';
  }
  if (/\b(ticket|report|bug|problem|error|broken|issue|refund)\b/.test(lower)) {
    return 'Reviewing support details…';
  }
  if (/\b(find|tool|pdf|image|photo|product|hanap|search|shiftcraft|rentfolio|medledger|qbank)\b/.test(lower)) {
    return 'Searching tools & products…';
  }
  return 'Thinking…';
}

export function ShelfAssistant({
  currentContext,
  user,
  onOpenToolById,
  onOpenProductById,
  onOpenMyShelf,
}: ShelfAssistantProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState('Thinking…');
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      content:
        'Hi! I can help you find tools, run quick PH calculations, check your orders/credits, or file a support ticket. Ask in English, Filipino, or Taglish.',
    },
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, busy]);

  const handleActionClick = (action: AssistantAction) => {
    if (action.type === 'open_tool') {
      const toolId = typeof action.payload.toolId === 'string' ? action.payload.toolId : '';
      if (toolId && onOpenToolById) {
        onOpenToolById(toolId);
        setOpen(false);
      }
      return;
    }
    if (action.type === 'open_product') {
      const productId = typeof action.payload.productId === 'string' ? action.payload.productId : '';
      if (productId && onOpenProductById) {
        onOpenProductById(productId);
        setOpen(false);
      }
      return;
    }
    if (action.type === 'open_myshelf') {
      if (onOpenMyShelf) {
        onOpenMyShelf();
        setOpen(false);
      }
    }
  };

  const sendMessage = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || busy) return;
    setInput('');
    const nextHistory: ChatMsg[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextHistory);
    setStatusText(inferStatusText(trimmed));
    setBusy(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (user) {
        try {
          const token = await user.getIdToken();
          if (token) headers.Authorization = `Bearer ${token}`;
        } catch {
          // Proceed unauthenticated if token refresh fails
        }
      }

      const res = await fetch('/api/chat/assistant', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          context: currentContext,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            data.reply ||
            'Sorry, I could not reach support right now. Please try submitting a ticket in My Shelf.',
          actions: Array.isArray(data.actions) ? data.actions : undefined,
          toolCallsUsed: Array.isArray(data.toolCallsUsed) ? data.toolCallsUsed : undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            'Connection issue reaching Shelf Assistant. Please try again or submit a support ticket in My Shelf.',
          actions: onOpenMyShelf
            ? [{ type: 'open_myshelf', label: 'Go to My Shelf', payload: { view: 'myshelf' } }]
            : undefined,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 no-print">
      {open ? (
        <div className="flex h-[500px] w-[360px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] shadow-sm dark:border-[#27272A] dark:bg-[#18181B]">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#FFFFFF] px-4 py-3 dark:border-[#27272A] dark:bg-[#18181B]">
            <div>
              <p className="flex items-center gap-1.5 text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                <Sparkles className="h-3.5 w-3.5 text-accent-ink dark:text-[#FAFAFA]" />
                Shelf Assistant
              </p>
              <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                English · Filipino · Taglish{user ? ' · Signed in' : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-[4px] p-1.5 text-[#6B7280] hover:bg-[#F4F4F5] dark:text-[#A1A1AA] dark:hover:bg-[#1F1F23]"
              aria-label="Close assistant"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF9F6] p-4 text-[13px] dark:bg-[#09090B]">
            {messages.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex flex-col items-end' : 'flex flex-col items-start gap-1.5'}>
                <div
                  className={`max-w-[88%] rounded-lg px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-accent-fill text-white dark:bg-[#FAFAFA] dark:text-[#09090B]'
                      : 'border border-[#E5E7EB] bg-[#FFFFFF] text-[#111827] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]'
                  }`}
                >
                  {m.content}
                </div>

                {m.role === 'assistant' && m.actions && m.actions.length > 0 && (
                  <div className="flex max-w-[92%] flex-wrap gap-1.5 pt-0.5">
                    {m.actions.map((action, idx) => (
                      <button
                        key={`${action.type}-${idx}`}
                        type="button"
                        onClick={() => handleActionClick(action)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#D4D4D8] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#111827] transition-colors hover:border-accent-ink hover:bg-accent-fill hover:text-white dark:border-[#3F3F46] dark:bg-[#18181B] dark:text-[#FAFAFA] dark:hover:bg-[#FAFAFA] dark:hover:text-[#09090B]"
                      >
                        <span>{action.label}</span>
                        <ArrowRight className="h-3 w-3 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {busy && (
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#FFFFFF] px-3 py-1.5 text-[12px] text-[#6B7280] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-accent-ink dark:text-[#FAFAFA]" />
                <span>{statusText}</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {messages.length <= 2 && (
            <div className="flex flex-wrap gap-1.5 border-t border-[#E5E7EB] bg-[#FFFFFF] px-3 py-2.5 dark:border-[#27272A] dark:bg-[#18181B]">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sendMessage(s)}
                  className="rounded-[4px] border border-[#E5E7EB] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#6B7280] transition-colors hover:border-line-hover hover:text-[#111827] dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[#E5E7EB] bg-[#FFFFFF] p-3 dark:border-[#27272A] dark:bg-[#18181B]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything…"
              className="h-10 min-w-0 flex-1 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3 text-[13px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent-fill text-white hover:bg-accent-fill-hover disabled:opacity-50 dark:bg-[#FAFAFA] dark:text-[#09090B]"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-11 items-center gap-2 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[13px] font-semibold text-[#111827] transition-transform dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]"
          aria-label="Open Shelf Assistant"
        >
          <MessageSquare className="h-4 w-4 text-accent-ink dark:text-[#FAFAFA]" />
          <span>Help</span>
        </button>
      )}
    </div>
  );
}
