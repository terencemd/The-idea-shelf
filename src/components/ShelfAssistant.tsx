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
        <div className="flex h-[460px] w-[340px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-[20px] border border-[#E8E9F0] bg-[#FFFFFF] shadow-[0_20px_50px_rgba(32,35,57,0.16)] dark:border-[#353842] dark:bg-[#22242A] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          <div className="flex items-center justify-between border-b border-[#E8E9F0] bg-[#FFFFFF] px-4 py-3 dark:border-[#353842] dark:bg-[#22242A]">
            <div>
              <p className="text-[14px] font-semibold text-[#202339] dark:text-[#F4F5F8]">Shelf Assistant</p>
              <p className="text-[11px] text-[#62677A] dark:text-[#B8BDCA]">English · Filipino · Taglish</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-[8px] p-1.5 text-[#62677A] hover:bg-[#F3F4F8] dark:text-[#B8BDCA] dark:hover:bg-[#292C33]"
              aria-label="Close assistant"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#FAFAFC] p-4 text-[13px] dark:bg-[#17181C]">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-[14px] px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'ml-auto bg-[#5146D8] text-white dark:bg-[#A7A2FF] dark:text-[#17181C]'
                    : 'border border-[#E8E9F0] bg-[#FFFFFF] text-[#202339] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]'
                }`}
              >
                {m.content}
              </div>
            ))}
            {busy && <p className="text-[12px] text-[#62677A] dark:text-[#B8BDCA]">Replying…</p>}
            <div ref={endRef} />
          </div>

          {messages.length <= 2 && (
            <div className="flex flex-wrap gap-1.5 border-t border-[#E8E9F0] bg-[#FFFFFF] px-3 py-2.5 dark:border-[#353842] dark:bg-[#22242A]">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sendMessage(s)}
                  className="rounded-[8px] border border-[#E8E9F0] bg-[#FAFAFC] px-2.5 py-1 text-[11px] font-medium text-[#62677A] transition-colors hover:border-[#5146D8]/40 hover:text-[#202339] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#B8BDCA] dark:hover:text-[#F4F5F8]"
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
            className="flex items-center gap-2 border-t border-[#E8E9F0] bg-[#FFFFFF] p-3 dark:border-[#353842] dark:bg-[#22242A]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything…"
              className="h-10 min-w-0 flex-1 rounded-[10px] border border-[#E8E9F0] bg-[#FAFAFC] px-3 text-[13px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#5146D8] text-white hover:bg-[#4237C4] disabled:opacity-50 dark:bg-[#A7A2FF] dark:text-[#17181C]"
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
          className="inline-flex h-11 items-center gap-2 rounded-[12px] border border-[#E8E9F0] bg-[#FFFFFF] px-4 text-[13px] font-semibold text-[#202339] shadow-[0_8px_24px_rgba(32,35,57,0.12)] transition-transform hover:-translate-y-0.5 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8] dark:shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
          aria-label="Open Shelf Assistant"
        >
          <MessageSquare className="h-4 w-4 text-[#5146D8] dark:text-[#A7A2FF]" />
          <span>Help</span>
        </button>
      )}
    </div>
  );
}
