"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Markdown from "react-markdown";
import { Send } from "@/components/icons";

type Message = { id: string; role: "user" | "model"; text: string };

const STARTERS = [
  "I've had a headache for two days. What can I take?",
  "How do I know if a fever is serious?",
  "What should I ask my doctor about high blood pressure?",
];

export function Chat({
  conversationId,
  initialMessages,
  configured,
  firstName,
}: {
  conversationId?: string;
  initialMessages: Message[];
  configured: boolean;
  firstName: string;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const idRef = useRef(conversationId);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setError("");
    setBusy(true);
    setInput("");
    const replyId = `r-${Date.now()}`;
    setMessages((m) => [...m, { id: `u-${Date.now()}`, role: "user", text: message }, { id: replyId, role: "model", text: "" }]);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: idRef.current, message }),
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "The assistant couldn't answer just now. Try again in a moment.");
      }
      const newId = res.headers.get("X-Conversation-Id");
      const isNew = !idRef.current && newId;
      idRef.current = newId ?? idRef.current;

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((m) => m.map((x) => (x.id === replyId ? { ...x, text: x.text + chunk } : x)));
      }
      // Put the new conversation in the URL and the sidebar list.
      if (isNew) router.replace(`/patient/assistant?c=${newId}`, { scroll: false });
      else router.refresh();
    } catch (err) {
      setMessages((m) => m.filter((x) => x.id !== replyId || x.text));
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setInput(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel flex min-h-[32rem] flex-col lg:h-[calc(100dvh-14rem)]">
      <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6" aria-live="polite">
        {messages.length === 0 ? (
          <div className="py-6">
            <p className="font-display text-2xl font-bold">Hi {firstName}, what&apos;s on your mind?</p>
            <p className="mt-1 text-ink-soft">Ask about symptoms, medicines, test results or anything else about your health.</p>
            {configured ? (
              <div className="mt-6 flex flex-col items-start gap-2">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-[var(--radius-control)] border border-line px-3.5 py-2 text-left text-[0.95rem] hover:border-teal hover:text-teal-deep"
                  >
                    {s}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-6 rounded-[var(--radius-control)] bg-amber-wash px-4 py-3 text-amber">
                The assistant isn&apos;t switched on yet. Add a Gemini API key on the server to enable it.
              </p>
            )}
          </div>
        ) : (
          messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <p className="max-w-[85%] rounded-[14px] rounded-br-[4px] bg-ink px-4 py-2.5 whitespace-pre-wrap text-white">{m.text}</p>
              </div>
            ) : (
              <div key={m.id} className="max-w-[92%]">
                {m.text ? (
                  <div className="prose-chat">
                    <Markdown>{m.text}</Markdown>
                  </div>
                ) : (
                  <p className="text-ink-soft">Thinking…</p>
                )}
              </div>
            ),
          )
        )}
        <div ref={endRef} />
      </div>

      <form
        className="border-t border-line-soft p-3 sm:p-4"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        {error ? (
          <p role="alert" className="mb-2 text-[0.925rem] text-alert">
            {error}
          </p>
        ) : null}
        <div className="flex items-end gap-2">
          <label htmlFor="message" className="sr-only">
            Your message
          </label>
          <textarea
            id="message"
            rows={2}
            maxLength={2000}
            value={input}
            disabled={!configured}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder="Type your question. Press Enter to send, Shift+Enter for a new line."
            className="field min-h-0 flex-1 resize-none"
          />
          <button type="submit" className="btn btn-primary" disabled={busy || !input.trim() || !configured} aria-label="Send">
            <Send size={18} />
          </button>
        </div>
      </form>
    </section>
  );
}
