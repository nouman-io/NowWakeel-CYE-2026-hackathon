"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { startUrgentPolling } from "./polling";
import { caseEvent, urgentConnectedEvent } from "./events";

type ChatMessage = {
  id: number;
  body: string;
  mine: boolean;
  created_at: string;
  read_at: string | null;
};

export function UrgentLiveChat({
  requestId,
  viewer,
  title = "Live chat",
}: {
  requestId: string;
  viewer: "client" | "lawyer";
  title?: string;
}) {
  const [caseId, setCaseId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const lastReadRef = useRef(0);

  const resolveCaseId = useCallback(async () => {
    if (caseId) return caseId;
    const res = await fetch(`/api/case-workspace/source/urgent/${requestId}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { id?: string };
    if (data?.id) {
      setCaseId(data.id);
      return data.id;
    }
    return null;
  }, [caseId, requestId]);

  const loadMessages = useCallback(async () => {
    try {
      const id = await resolveCaseId();
      if (!id) {
        setLoading(false);
        return;
      }
      const res = await fetch(`/api/case-workspace/${id}/messages`, { cache: "no-store" });
      if (!res.ok) {
        setLoading(false);
        return;
      }
      const payload = (await res.json()) as { items?: ChatMessage[] };
      const ordered = [...(payload.items ?? [])].reverse();
      setMessages(ordered);
      setError("");
      const maxIncoming = ordered.reduce((max, item) => (!item.mine && !item.read_at && item.id > max ? item.id : max), 0);
      if (maxIncoming > lastReadRef.current) {
        lastReadRef.current = maxIncoming;
        void fetch(`/api/case-workspace/${id}/messages/read`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ through: maxIncoming }),
        }).catch(() => {});
      }
    } catch {
      setError("Could not refresh messages.");
    } finally {
      setLoading(false);
    }
  }, [resolveCaseId]);

  useEffect(() => {
    const boot = window.setTimeout(() => void loadMessages(), 0);
    const stopPolling = startUrgentPolling(() => void loadMessages(), { fallbackMs: 6000, connectedMs: 20000 });
    const reload = () => {
      if (document.visibilityState === "visible") void loadMessages();
    };
    window.addEventListener(caseEvent, reload);
    window.addEventListener(urgentConnectedEvent, reload);
    window.addEventListener("online", reload);
    document.addEventListener("visibilitychange", reload);
    return () => {
      window.clearTimeout(boot);
      stopPolling();
      window.removeEventListener(caseEvent, reload);
      window.removeEventListener(urgentConnectedEvent, reload);
      window.removeEventListener("online", reload);
      document.removeEventListener("visibilitychange", reload);
    };
  }, [loadMessages]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setError("");
    try {
      const id = await resolveCaseId();
      if (!id) {
        setError("Live chat is not ready yet. Try again in a moment.");
        return;
      }
      const res = await fetch(`/api/case-workspace/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operationId: crypto.randomUUID(),
          body: text,
        }),
      });
      if (!res.ok) {
        setError("Message could not be sent. Please retry.");
        return;
      }
      setDraft("");
      await loadMessages();
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="driver-chat-box" aria-label={title}>
      <div className="driver-chat-head">
        <strong>{title}</strong>
        <span>{viewer === "lawyer" ? "Direct to client" : "Direct to lawyer"}</span>
      </div>
      <div className="driver-chat-messages" ref={listRef}>
        {loading ? (
          <p className="emergency-muted" role="status">Loading live messages…</p>
        ) : !caseId ? (
          <p className="emergency-muted">Chat unlocks as soon as the case channel is ready.</p>
        ) : messages.length === 0 ? (
          <p className="emergency-muted">No messages yet. Share arrival updates or quick instructions here.</p>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`driver-chat-bubble ${msg.mine ? "driver-chat-bubble--mine" : ""}`}>
              <p>{msg.body}</p>
              <time dateTime={msg.created_at}>
                {new Date(msg.created_at).toLocaleTimeString("en-PK", {
                  timeZone: "Asia/Karachi",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
            </div>
          ))
        )}
      </div>
      {error && <p className="driver-chat-error" role="alert">{error}</p>}
      <form className="driver-chat-form" onSubmit={(e) => void send(e)}>
        <input
          type="text"
          aria-label={viewer === "lawyer" ? "Message client" : "Message lawyer"}
          maxLength={4000}
          placeholder={viewer === "lawyer" ? "Message client (e.g. Gate 2 par hoon)…" : "Message lawyer…"}
          value={draft}
          disabled={!caseId || sending}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" data-no-loading disabled={!caseId || sending || !draft.trim()}>
          {sending ? "Sending…" : "Send"}
        </button>
      </form>
    </section>
  );
}
