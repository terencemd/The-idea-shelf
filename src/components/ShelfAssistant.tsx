import { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

const SUGGESTIONS = [
  'Find a tool',
  'Check my credits',
  'Help with payment',
  'Find my download',
  'Report a problem',
];

export function ShelfAssistant({ currentContext }: { currentContext: string }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      content: "Hi! How can I help you find a tool or check your order? Feel free to ask in English, Filipino, or Taglish.",
    },
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || busy) return;
    setInput('');
    const nextHistory: ChatMsg[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextHistory);
    setBusy(true);
    try {
      const res = await fetch('/api/chat/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-8),
          context: currentContext,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply || 'Sorry, I could not reach support right now. Please try submitting a ticket in My Shelf.',
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Connection issue reaching Shelf Assistant. Please try again or submit a support ticket in My Shelf.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 no-print">
      {open ? (
        <div className="flex h-[460px] w-[340px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] shadow-sm dark:border-[#27272A] dark:bg-[#18181B]">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#FFFFFF] px-4 py-3 dark:border-[#27272A] dark:bg-[#18181B]">
            <div>
              <p className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">Shelf Assistant</p>
              <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">English · Filipino · Taglish</p>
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

          <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#FAF9F6] p-4 text-[13px] dark:bg-[#09090B]">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-lg px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'ml-auto bg-accent-fill text-white dark:bg-[#FAFAFA] dark:text-[#09090B]'
                    : 'border border-[#E5E7EB] bg-[#FFFFFF] text-[#111827] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]'
                }`}
              >
                {m.content}
              </div>
            ))}
            {busy && <p className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">Replying…</p>}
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
