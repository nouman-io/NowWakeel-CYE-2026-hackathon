"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { fee, localTime } from "@/lib/catalog/format";
import type { BroadcastFeedItem, RadarView } from "./api";
import { categoryLabel, modeLabel } from "./constants";
import { urgentRefreshEvent } from "./events";

export function LawyerRadar({ initial }: { initial: RadarView }) {
  const router = useRouter();
  const [radar, setRadar] = useState<RadarView>(initial);
  const [counterOpen, setCounterOpen] = useState<string | null>(null);
  const [counterPkr, setCounterPkr] = useState<Record<string, string>>({});
  const [counterNote, setCounterNote] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const refreshRadar = useCallback(async () => {
    try {
      const res = await fetch("/api/emergency-dispatch/radar", { cache: "no-store" });
      if (!res.ok) return;
      setRadar((await res.json()) as RadarView);
    } catch {
      // Retry on next poll.
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshRadar();
    }, 3000);
    const onSignal = () => {
      void refreshRadar();
      router.refresh();
    };
    window.addEventListener(urgentRefreshEvent, onSignal);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(urgentRefreshEvent, onSignal);
    };
  }, [refreshRadar, router]);

  async function respond(item: BroadcastFeedItem, kind: "ACCEPT" | "COUNTER" | "DECLINED") {
    setBusyId(item.intakeId);
    setErrorMsg("");
    let amountMinor: number | null = null;
    if (kind === "COUNTER") {
      const val = Number(counterPkr[item.intakeId] ?? "");
      if (!Number.isFinite(val) || val <= 0) {
        setErrorMsg("Enter a valid counter-offer fee in PKR.");
        setBusyId(null);
        return;
      }
      amountMinor = Math.round(val * 100);
    }
    try {
      const res = await fetch(`/api/emergency-dispatch/respond?intakeId=${item.intakeId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          amountMinor,
          note: (counterNote[item.intakeId] ?? "").trim() || null,
        }),
      });
      if (!res.ok) {
        const info = await res.json().catch(() => null);
        setErrorMsg(
          info?.detail === "URGENT_LAWYER_OR_QUOTE_UNAVAILABLE"
            ? "Make sure your live location is ON and you are not busy with another active request."
            : "Could not send response. Refreshing radar…"
        );
      } else {
        setCounterOpen(null);
      }
      await refreshRadar();
    } catch {
      setErrorMsg("Network error while sending your response.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="emergency-card" aria-live="polite">
      <h2>Nearby client broadcasts (5–10 km radar)</h2>
      {errorMsg && <p role="alert">{errorMsg}</p>}
      {!radar.presence.accepting || !radar.presence.fresh ? (
        <p className="emergency-muted">Go online above and keep your location ON to receive nearby client broadcasts.</p>
      ) : radar.items.length === 0 ? (
        <p className="emergency-muted">
          No open client broadcasts within 5–10 km right now. Matching requests appear here automatically.
        </p>
      ) : (
        <ul className="emergency-roster">
          {radar.items.map((item) => {
            const clientOffer = item.offeredAmountMinor ?? item.publishedAmountMinor;
            const sent = item.myOffer;
            return (
              <li className="emergency-card emergency-radar-card" key={item.intakeId}>
                <div className="emergency-radar-head">
                  <div>
                    <span className="emergency-tag">{categoryLabel(item.category)}</span>
                    <p>
                      <strong>{modeLabel(item.mode)}</strong> · {item.city}
                      {item.district ? ` · ${item.district}` : ""} ·{" "}
                      {typeof item.distanceKm === "number" ? `${item.distanceKm.toFixed(1)} km away` : `Within ${item.radiusKm} km`}
                    </p>
                  </div>
                  <div className="emergency-offer-badge emergency-offer-badge--counter">
                    Client offer: {fee(clientOffer)}
                  </div>
                </div>

                <p className="emergency-inset">{item.situation}</p>
                <p className="emergency-radar-meta">
                  Your published fee: {fee(item.publishedAmountMinor)} · Expires {localTime(item.broadcastExpiresAt)}
                </p>

                {item.acceptedRequestId ? (
                  <div className="emergency-actions">
                    <Link className="emergency-action" href={`/lawyer/urgent/${item.acceptedRequestId}`}>
                      Client chose you! Open active request →
                    </Link>
                  </div>
                ) : (
                  <>
                    {sent && (
                      <p className="emergency-live" role="status">
                        {sent.kind === "ACCEPT" ? "Accepted" : "Counter-offer sent"} at {fee(sent.offeredAmountMinor)} · Waiting for client…
                      </p>
                    )}
                    <div className="emergency-actions">
                      <button
                        type="button"
                        className="emergency-action"
                        disabled={busyId === item.intakeId}
                        onClick={() => void respond(item, "ACCEPT")}
                      >
                        Accept {fee(clientOffer)}
                      </button>
                      <button
                        type="button"
                        className="emergency-exit"
                        disabled={busyId === item.intakeId}
                        onClick={() => setCounterOpen((cur) => (cur === item.intakeId ? null : item.intakeId))}
                      >
                        Counter-offer
                      </button>
                      <button
                        type="button"
                        className="emergency-exit"
                        disabled={busyId === item.intakeId}
                        onClick={() => void respond(item, "DECLINED")}
                      >
                        Skip
                      </button>
                    </div>

                    {counterOpen === item.intakeId && (
                      <div className="emergency-inset" style={{ marginTop: ".65rem" }}>
                        <div className="emergency-offer-row">
                          <label>
                            Counter-offer (PKR)
                            <input
                              type="number"
                              min={500}
                              max={1000000}
                              step={100}
                              value={counterPkr[item.intakeId] ?? String(Math.round(item.publishedAmountMinor / 100))}
                              onChange={(e) => setCounterPkr((prev) => ({ ...prev, [item.intakeId]: e.target.value }))}
                            />
                          </label>
                          <label>
                            Short note (optional)
                            <input
                              type="text"
                              maxLength={200}
                              placeholder="e.g. Can reach in 15 mins"
                              value={counterNote[item.intakeId] ?? ""}
                              onChange={(e) => setCounterNote((prev) => ({ ...prev, [item.intakeId]: e.target.value }))}
                            />
                          </label>
                        </div>
                        <div className="emergency-actions">
                          <button
                            type="button"
                            className="emergency-action"
                            disabled={busyId === item.intakeId}
                            onClick={() => void respond(item, "COUNTER")}
                          >
                            Send counter-offer
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
