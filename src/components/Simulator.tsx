"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Bubble = { from: "bot" | "citizen"; text: string; at: string };

/**
 * 10.6 · Preview with the live simulator — a WhatsApp-style chat that runs the
 * real flow engine, so it replies exactly as it will on WhatsApp.
 */
export default function Simulator({
  botId,
  botName,
  onClose,
  embedded = false,
}: {
  botId: string;
  botName: string;
  onClose?: () => void;
  embedded?: boolean;
}) {
  const [messages, setMessages] = useState<Bubble[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(true);
  const [done, setDone] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  const now = () =>
    new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

  /** Opens a fresh session and replays the bot's opening messages. */
  const load = useCallback(async () => {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ botId }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMessages([{ from: "bot", text: data.error ?? "Could not start the chat.", at: now() }]);
      return;
    }
    setSessionId(data.sessionId);
    setMessages(
      data.replies.map((r: { text: string }) => ({ from: "bot" as const, text: r.text, at: now() })),
    );
    setDone(data.done);
  }, [botId]);

  useEffect(() => {
    // Opening the chat is a request to an external system; the state it sets
    // lands after the await, once the bot has replied.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  /** The restart icon — begin the conversation again. */
  function restart() {
    setMessages([]);
    setSessionId(null);
    setDone(false);
    setBusy(true);
    load();
  }

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const value = text.trim();
    if (!value || !sessionId || busy) return;
    setText("");
    setMessages((m) => [...m, { from: "citizen", text: value, at: now() }]);
    setBusy(true);
    const res = await fetch(`/api/chat/${sessionId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: value }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMessages((m) => [...m, { from: "bot", text: data.error ?? "Something went wrong.", at: now() }]);
      return;
    }
    setMessages((m) => [
      ...m,
      ...data.replies.map((r: { text: string }) => ({ from: "bot" as const, text: r.text, at: now() })),
    ]);
    setDone(data.done);
  }

  const panel = (
    <div className="w-full max-w-sm bg-white rounded-2xl border border-line shadow-xl overflow-hidden flex flex-col h-[600px] max-h-[85vh]">
      <div className="bg-[#075e54] text-white px-4 py-2.5 flex items-center gap-2.5">
        <span className="w-8 h-8 rounded-full bg-white/20 grid place-items-center text-xs font-bold">
          सा
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold truncate">{botName}</p>
          <p className="text-[11px] text-white/70">
            {done ? "chat ended" : busy ? "typing…" : "online"}
          </p>
        </div>
        <button
          onClick={restart}
          title="Restart the conversation"
          aria-label="Restart the conversation"
          className="p-1.5 rounded-md hover:bg-white/15"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4">
            <path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close preview"
            className="p-1.5 rounded-md hover:bg-white/15"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}
      </div>

      <div ref={scroller} className="chat-wallpaper flex-1 overflow-y-auto p-3 space-y-1.5">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.from === "bot" ? "justify-start" : "justify-end"}`}>
            <div
              className={`pop-in max-w-[80%] rounded-lg px-2.5 py-1.5 text-[13px] whitespace-pre-line shadow-sm ${
                m.from === "bot" ? "bg-white" : "bg-[#dcf8c6]"
              }`}
            >
              {m.text}
              <span className="block text-[10px] text-black/40 text-right leading-none mt-1">
                {m.at}
              </span>
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start">
            <div className="bg-white rounded-lg px-3 py-2 text-[13px] text-muted shadow-sm">…</div>
          </div>
        )}
      </div>

      <form onSubmit={send} className="border-t border-line p-2 flex gap-2 bg-[#f0f0f0]">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={done ? "Chat ended — tap restart" : "Type a message"}
          disabled={done}
          className="flex-1 min-w-0 rounded-full border border-line bg-white px-3.5 py-2 text-[13px] outline-none focus:border-teal-600 disabled:bg-paper"
        />
        <button
          type="submit"
          disabled={done || busy}
          aria-label="Send"
          className="w-9 h-9 rounded-full bg-[#075e54] text-white grid place-items-center disabled:opacity-50"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
            <path d="M2 21l21-9L2 3v7l15 2-15 2z" />
          </svg>
        </button>
      </form>
    </div>
  );

  if (embedded) return panel;

  return (
    <div
      className="fixed inset-0 z-40 bg-navy-900/40 backdrop-blur-[2px] grid place-items-center p-4"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()}>{panel}</div>
    </div>
  );
}
