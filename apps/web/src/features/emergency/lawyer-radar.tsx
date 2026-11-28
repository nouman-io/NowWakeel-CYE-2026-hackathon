"use client";

import { startUrgentPolling } from "./polling";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fee, localTime } from "@/lib/catalog/format";
import type { BroadcastFeedItem, RadarView } from "./api";
import { categoryLabel, modeLabel } from "./constants";
import { urgentRefreshEvent } from "./events";
import { LocationMap, type ClientRequestPin } from "./location-map";

export function LawyerRadar({ initial }: { initial: RadarView }) {
  const router = useRouter();
  const [radar, setRadar] = useState<RadarView>(initial);
  const [counterOpen, setCounterOpen] = useState<string | null>(null);
  const [counterPkr, setCounterPkr] = useState<Record<string, string>>({});
  const [counterNote, setCounterNote] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [feedUnavailable, setFeedUnavailable] = useState(false);
  const current = useRef(initial);
  const refreshing = useRef(false);
  const responseRevision = useRef(0);

  const refreshRadar = useCallback(async () => {
    if (refreshing.current) return;
    refreshing.current = true;
    const revision = responseRevision.current;
    try {
      const res = await fetch("/api/emergency-dispatch/radar", { cache: "no-store" });
      if (!res.ok) {
        setFeedUnavailable(true);
        return;
      }
      const next = (await res.json()) as RadarView;
      if (revision !== responseRevision.current) return;
      // A chosen offer leaves the open radar. Refresh the assigned inbox even without realtime.
      const visible = new Set(next.items.map(item => item.intakeId));
      const previous = current.current;
      current.current = next;
      setRadar(next);
      setFeedUnavailable(false);
      if (previous.items.some(item => item.myOffer?.state === "PENDING" && !visible.has(item.intakeId))) router.refresh();
    } catch {
      setFeedUnavailable(true);
    } finally {
      refreshing.current = false;
    }
  }, [router]);

  useEffect(() => {
    const refreshVisible = () => {
      if (document.visibilityState === "visible") void refreshRadar();
    };
    const stopPolling = startUrgentPolling(refreshVisible);
    window.addEventListener(urgentRefreshEvent, refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      stopPolling();
      window.removeEventListener(urgentRefreshEvent, refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [refreshRadar]);

  async function respond(item: BroadcastFeedItem, kind: "ACCEPT" | "COUNTER" | "DECLINED") {
    setBusyId(item.intakeId);
    setErrorMsg("");
    let amountMinor: number | null = null;
    if (kind === "COUNTER") {
      const val = Number(counterPkr[item.intakeId] ?? Math.round(item.publishedAmountMinor / 100));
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
          (info?.code ?? info?.detail) === "URGENT_LAWYER_OR_QUOTE_UNAVAILABLE"
            ? "Make sure your live location is ON and you are not busy with another active request."
            : "Could not send response. Refreshing radar…"
        );
      } else {
        setCounterOpen(null);
        const offer = await res.json() as NonNullable<BroadcastFeedItem["myOffer"]>;
        responseRevision.current += 1;
        const previous = current.current;
        const items = kind === "DECLINED" ? previous.items.filter(row => row.intakeId !== item.intakeId)
          : previous.items.map(row => row.intakeId === item.intakeId ? { ...row, myOffer: offer } : row);
        const next = { ...previous, items };
        current.current = next;
        setRadar(next);
      }
      await refreshRadar();
    } catch {
      setErrorMsg("Network error while sending your response.");
    } finally {
      setBusyId(null);
    }
  }

  const lawyerCoords = useMemo(() => (
    typeof radar.presence.latitude === "number" && typeof radar.presence.longitude === "number"
      ? { latitude: radar.presence.latitude, longitude: radar.presence.longitude }
      : null
  ), [radar.presence.latitude, radar.presence.longitude]);

  const clientPins = useMemo<ClientRequestPin[]>(() => (
    radar.items
      .filter((item) => typeof item.clientLatitude === "number" && typeof item.clientLongitude === "number")
      .map((item) => ({
        id: item.intakeId,
        label: `${categoryLabel(item.category)} · ${modeLabel(item.mode)}${typeof item.distanceKm === "number" ? ` · ${item.distanceKm.toFixed(1)} km` : ""}`,
        latitude: item.clientLatitude as number,
        longitude: item.clientLongitude as number,
        radiusKm: item.radiusKm,
        amountMinor: item.offeredAmountMinor ?? item.publishedAmountMinor,
        responded: Boolean(item.myOffer),
      }))
  ), [radar.items]);

  return (
    <section className="emergency-card" aria-live="polite">
      <h2>Live request inbox</h2>
      {radar.presence.accepting && radar.presence.fresh && (lawyerCoords || clientPins.length > 0) && (
        <div style={{ marginBottom: "1rem" }}>
          <div className="emergency-tracking-legend" style={{ marginBottom: ".5rem" }}>
            <span>● Your location</span>
            <span>● Nearby client broadcasts ({clientPins.length})</span>
          </div>
          <LocationMap
            appearance="dispatch"
            meeting={lawyerCoords}
            clientRequests={clientPins}
          />
        </div>
      )}
      {feedUnavailable && <p role="status">Live refresh is temporarily unavailable. The inbox will retry automatically.</p>}
      {errorMsg && <p role="alert">{errorMsg}</p>}
      {!radar.presence.accepting || !radar.presence.fresh ? (
        <p className="emergency-muted">Turn on urgent availability and share your location to receive nearby requests.</p>
      ) : radar.items.length === 0 ? (
        <p className="emergency-muted">
          No matching requests right now. New requests appear here automatically.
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
                      {typeof item.distanceKm === "number" ? `${item.distanceKm.toFixed(1)} km away` : "Service-area match"}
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
                        {sent.kind === "ACCEPT" ? "Availability sent" : "Counter-offer sent"} at {fee(sent.offeredAmountMinor)} · Waiting for client…
                      </p>
                    )}
                    <div className="emergency-actions">
                      <button
                        type="button"
                        className="emergency-action"
                        data-no-loading
                        disabled={busyId !== null}
                        onClick={() => void respond(item, "ACCEPT")}
                      >
                        Accept {fee(clientOffer)}
                      </button>
                      <button
                        type="button"
                        className="emergency-exit"
                        data-no-loading
                        disabled={busyId !== null}
                        onClick={() => setCounterOpen((cur) => (cur === item.intakeId ? null : item.intakeId))}
                      >
                        Counter-offer
                      </button>
                      <button
                        type="button"
                        className="emergency-exit"
                        data-no-loading
                        disabled={busyId !== null}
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
                            data-no-loading
                        disabled={busyId !== null}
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
