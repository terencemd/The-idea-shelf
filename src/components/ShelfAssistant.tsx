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
      content: "Hi! I'm your Shelf Assistant. How can I help you today? You can ask in English, Filipino, or Taglish.",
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
        <div className="flex h-[460px] w-[340px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-[#131C2D] shadow-xl">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-slate-800 bg-[#17243B] px-4 py-3 text-white">
            <div>
              <p className="text-sm font-semibold">Shelf Assistant</p>
              <p className="text-[11px] text-slate-300">English · Filipino · Taglish</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="rounded p-1 hover:bg-white/10" aria-label="Close assistant">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-xl px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'ml-auto bg-[#147D78] text-white'
                    : 'bg-[#FAF9F6] dark:bg-[#0E1522] text-[#202936] dark:text-slate-200 border border-[#E5E7EB] dark:border-slate-800'
                }`}
              >
                {m.content}
              </div>
            ))}
            {busy && <p className="text-xs text-[#667085]">Replying…</p>}
            <div ref={endRef} />
          </div>

          {messages.length <= 2 && (
            <div className="flex flex-wrap gap-1.5 border-t border-[#E5E7EB] dark:border-slate-800 px-3 py-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sendMessage(s)}
                  className="rounded-md border border-[#E5E7EB] dark:border-slate-700 px-2 py-1 text-[11px] font-medium text-[#475467] dark:text-slate-300 hover:border-[#147D78] hover:text-[#147D78]"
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
            className="flex items-center gap-2 border-t border-[#E5E7EB] dark:border-slate-800 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything…"
              className="min-w-0 flex-1 rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#147D78] p-2 text-white hover:bg-[#0F5C59] disabled:opacity-50"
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
          className="inline-flex items-center gap-2 rounded-full bg-[#17243B] dark:bg-[#147D78] px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.02]"
          aria-label="Open Shelf Assistant"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Shelf Assistant</span>
        </button>
      )}
    </div>
  );
}
