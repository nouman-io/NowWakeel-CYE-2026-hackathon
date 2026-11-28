"use client";

import requestStyles from "./request-controls.module.css";

import { startUrgentPolling } from "./polling";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fee, localTime } from "@/lib/catalog/format";
import type { BroadcastOffer, DispatchView } from "./api";
import { categoryLabel, modeLabel, urgentRoot } from "./constants";
import { urgentConnectedEvent, urgentRefreshEvent } from "./events";
import { UrgentLive } from "./live";
import { LocationMap, type NearbyLawyerPin } from "./location-map";
import { EmergencyHeading } from "./portal";

function formatRemaining(expiresAt: string | null | undefined, nowMs: number) {
  if (!expiresAt) return "";
  const diff = Math.max(0, Math.floor((Date.parse(expiresAt) - nowMs) / 1000));
  const mins = Math.floor(diff / 60);
  const secs = diff % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function BroadcastCountdown({ expiresAt }: { expiresAt: string | null | undefined }) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const tick = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, []);
  return <>{formatRemaining(expiresAt, nowMs)}</>;
}

export function LiveDispatchClient({ initial }: { initial: DispatchView }) {
  const router = useRouter();
  const [view, setView] = useState<DispatchView>(initial);
  const [offerPkr, setOfferPkr] = useState(
    initial.intake.offeredAmountMinor ? String(Math.round(initial.intake.offeredAmountMinor / 100)) : ""
  );
  const [radiusKm, setRadiusKm] = useState<number>(
    Math.min(400, Math.max(10, Math.round(initial.intake.radiusKm || 10)))
  );
  const [busy, setBusy] = useState(false);
  const [choosingId, setChoosingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");

  const refreshing = useRef(false);
  const refreshAgain = useRef(false);
  const intake = view.intake;
  const advocateCount = new Set(view.candidates.map(candidate => candidate.lawyerId)).size;
  const isBroadcasting = intake.broadcastState === "BROADCASTING";
  const editUrl = `${urgentRoot}/location?id=${intake.id}`;

  const refreshDispatch = useCallback(async (critical = false) => {
    if (refreshing.current) {
      if (critical) refreshAgain.current = true;
      return;
    }
    refreshing.current = true;
    try {
      do {
        refreshAgain.current = false;
        try {
          const res = await fetch(`/api/emergency-dispatch/dispatch?intakeId=${intake.id}`, { cache: "no-store" });
          if (res.ok) {
            const next = (await res.json()) as DispatchView;
            setView(current => next.intake.version >= current.intake.version ? next : current);
          }
        } catch {
          // Periodic poll retries silently.
        }
      } while (refreshAgain.current && document.visibilityState === "visible");
    } finally {
      refreshing.current = false;
    }
  }, [intake.id]);

  useEffect(() => {
    if (view.activeRequestId) {
      router.replace(`${urgentRoot}/requests/${view.activeRequestId}`);
    }
  }, [view.activeRequestId, router]);

  useEffect(() => {
    const refreshVisible = () => {
      if (document.visibilityState === "visible") void refreshDispatch();
    };
    const refreshLive = () => {
      if (document.visibilityState === "visible") void refreshDispatch(true);
    };
    const stopPolling = startUrgentPolling(refreshVisible);
    window.addEventListener(urgentRefreshEvent, refreshLive);
    window.addEventListener(urgentConnectedEvent, refreshLive);
    window.addEventListener("online", refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      stopPolling();
      window.removeEventListener(urgentRefreshEvent, refreshLive);
      window.removeEventListener(urgentConnectedEvent, refreshLive);
      window.removeEventListener("online", refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [refreshDispatch]);

  async function startOrUpdateBroadcast(nextRadius?: number, nextOfferMinor?: number | null) {
    setBusy(true);
    setStatusMessage("");
    const parsedOffer = nextOfferMinor !== undefined
      ? nextOfferMinor
      : offerPkr.trim() ? Math.round(Number(offerPkr) * 100) : null;
    if (parsedOffer !== null && (!Number.isFinite(parsedOffer) || parsedOffer < 0)) {
      setStatusMessage("Enter a valid offer amount in PKR.");
      setBusy(false);
      return;
    }
    try {
      const res = await fetch(`/api/emergency-dispatch/broadcast?intakeId=${intake.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intakeVersion: intake.version,
          offeredAmountMinor: parsedOffer,
          radiusKm: nextRadius ?? radiusKm,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setStatusMessage((err?.code ?? err?.detail) === "URGENT_OPEN_REQUEST"
          ? "An active urgent request already exists for this intake."
          : "Could not start broadcast. Refresh and try again.");
        await refreshDispatch();
        return;
      }
      const next = (await res.json()) as DispatchView;
      setView(next);
      setStatusMessage(
        next.intake.searchLatitude === null
          ? "Broadcast is live for your selected service area."
          : `Broadcast is live within ${next.intake.radiusKm} km of your pin.`
      );
    } catch {
      setStatusMessage("Network error while broadcasting. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelBroadcast() {
    setBusy(true);
    setStatusMessage("");
    try {
      const res = await fetch(`/api/emergency-dispatch/cancel?intakeId=${intake.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version: intake.version }),
      });
      if (res.ok) {
        setView((await res.json()) as DispatchView);
        setStatusMessage("Broadcast cancelled.");
      } else {
        setStatusMessage("Could not cancel the broadcast. Review its current status.");
        await refreshDispatch();
      }
    } catch {
      setStatusMessage("Could not reach the server. Try cancelling again.");
    } finally {
      setBusy(false);
    }
  }

  async function chooseOffer(offer: BroadcastOffer) {
    setChoosingId(offer.id);
    setStatusMessage("");
    try {
      const res = await fetch(
        `/api/emergency-dispatch/choose?intakeId=${intake.id}&offerId=${offer.id}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            intakeVersion: intake.version,
            offerVersion: offer.version,
            agreed: true,
          }),
        }
      );
      if (!res.ok) {
        setStatusMessage("Could not confirm this lawyer. Refreshing live offers…");
        await refreshDispatch();
        return;
      }
      const created = (await res.json()) as { id: string };
      router.push(`${urgentRoot}/requests/${created.id}`);
    } catch {
      setStatusMessage("Could not connect to confirm this lawyer. Retry.");
    } finally {
      setChoosingId(null);
    }
  }

  const centerPoint = useMemo(() => {
    const lat = intake.searchLatitude ?? intake.latitude;
    const lon = intake.searchLongitude ?? intake.longitude;
    return lat !== null && lon !== null ? { latitude: lat, longitude: lon } : null;
  }, [intake]);

  const nearbyPins = useMemo<NearbyLawyerPin[]>(() => {
    const byLawyer = new Map<string, NearbyLawyerPin>();
    for (const c of view.candidates) {
      if (typeof c.latitude === "number" && typeof c.longitude === "number") {
        byLawyer.set(c.lawyerId, {
          id: c.lawyerId,
          name: c.displayName,
          latitude: c.latitude,
          longitude: c.longitude,
          distanceKm: c.distanceKm,
          amountMinor: c.amountMinor,
          responded: false,
        });
      }
    }
    for (const o of view.offers) {
      if (o.state === "PENDING" && typeof o.lawyerLatitude === "number" && typeof o.lawyerLongitude === "number") {
        byLawyer.set(o.lawyerId, {
          id: o.lawyerId,
          name: o.displayName,
          latitude: o.lawyerLatitude,
          longitude: o.lawyerLongitude,
          distanceKm: o.distanceKm,
          amountMinor: o.offeredAmountMinor,
          responded: true,
        });
      }
    }
    return [...byLawyer.values()];
  }, [view.candidates, view.offers]);

  const pendingOffers = view.offers.filter((o) => o.state === "PENDING");

  return (<>
    <EmergencyHeading
      title={pendingOffers.length ? `${pendingOffers.length} lawyer ${pendingOffers.length === 1 ? "response" : "responses"} received` : "Nearby urgent lawyers & live offers"}
      description="Broadcast your problem and PKR offer. Registered lawyers with active location within 5–10 km can accept or counter-offer in real time."
    />
    <div className="emergency-columns emergency-discovery">
      <div className="emergency-stack">
        <UrgentLive refreshRoute={false} />
        <section className="emergency-card">
          <div className="emergency-inset">
            <span className="emergency-tag">{categoryLabel(intake.category)}</span>
            <p>
              <strong>{modeLabel(intake.mode)}</strong> · {intake.city}
              {intake.district ? ` · ${intake.district}` : ""}
              {centerPoint ? ` · ${intake.radiusKm} km radar` : " · City match"}
            </p>
            <p>{intake.situation}</p>
          </div>

          <div className="emergency-dispatch-controls">
            <div className="emergency-radius-bar" style={{ flexWrap: "wrap" }}>
              <span>Radius ({radiusKm} km):</span>
              <input
                type="range"
                aria-label="Search radius in kilometers"
                min={10}
                max={400}
                step={5}
                disabled={busy}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                onMouseUp={() => { if (isBroadcasting) void startOrUpdateBroadcast(radiusKm); }}
                onTouchEnd={() => { if (isBroadcasting) void startOrUpdateBroadcast(radiusKm); }}
                style={{ minWidth: "140px", flex: "1 1 140px" }}
              />
              {([10, 25, 50, 100, 200, 400] as const).map((km) => (
                <button
                  key={km}
                  type="button"
                  data-no-loading
                  disabled={busy}
                  className={radiusKm === km ? "emergency-pill emergency-pill--active" : "emergency-pill"}
                  onClick={() => {
                    setRadiusKm(km);
                    if (isBroadcasting) void startOrUpdateBroadcast(km);
                  }}
                >
                  {km} km
                </button>
              ))}
            </div>

            <div className="emergency-offer-row">
              <label>
                Your offer (PKR)
                <input
                  type="number"
                  min={500}
                  max={1000000}
                  step={100}
                  value={offerPkr}
                  placeholder="e.g. 3000"
                  onChange={(e) => setOfferPkr(e.target.value)}
                />
              </label>
              {isBroadcasting && (
                <button
                  type="button"
                  data-no-loading
                  className="emergency-pill"
                  disabled={busy}
                  onClick={() => {
                    const base = Number(offerPkr || "2500");
                    const raised = base + 500;
                    setOfferPkr(String(raised));
                    void startOrUpdateBroadcast(radiusKm, Math.round(raised * 100));
                  }}
                >
                  + PKR 500
                </button>
              )}
            </div>

            <div className="emergency-actions">
              <button
                type="button"
                data-no-loading
                className="emergency-action"
                disabled={busy}
                onClick={() => void startOrUpdateBroadcast()}
              >
                {isBroadcasting ? "Update broadcast" : "Broadcast offer to nearby lawyers"}
              </button>
              {isBroadcasting && (
                <button type="button" data-no-loading className="emergency-exit" disabled={busy} onClick={() => void cancelBroadcast()}>
                  Cancel broadcast
                </button>
              )}
              <Link prefetch={false} className="emergency-exit" href={editUrl}>Edit location / problem</Link>
            </div>

            {isBroadcasting && (
              <div className="emergency-status" role="status">
                <strong>Broadcasting live · <BroadcastCountdown expiresAt={intake.broadcastExpiresAt} /> remaining</strong>
                <p>
                  Showing {advocateCount} matching online {advocateCount === 1 ? "lawyer" : "lawyers"}{centerPoint ? ` within ${intake.radiusKm} km` : " in your service area"}. Incoming lawyer acceptances appear below automatically.
                </p>
              </div>
            )}
            {statusMessage && <p className="emergency-live" role="status">{statusMessage}</p>}
          </div>
        </section>

        <section className="emergency-card" aria-live="polite">
          <h2>Incoming lawyer responses ({pendingOffers.length})</h2>
          {pendingOffers.length === 0 ? (
            <p className="emergency-muted">
              {isBroadcasting
                ? "Waiting for nearby lawyers with active location to accept or counter-offer…"
                : "Press “Broadcast offer to nearby lawyers” above to invite acceptances and counter-offers."}
            </p>
          ) : (
            <ul className="emergency-roster">
              {pendingOffers.map((offer) => (
                <li className="emergency-card emergency-radar-card" key={offer.id}>
                  <div className="emergency-radar-head">
                    <div>
                      <h3>{offer.displayName}</h3>
                      <p>{offer.serviceName} · {offer.durationMinutes} min</p>
                    </div>
                    <span
                      className={`emergency-offer-badge ${
                        offer.kind === "ACCEPT" ? "emergency-offer-badge--accept" : "emergency-offer-badge--counter"
                      }`}
                    >
                      {offer.kind === "ACCEPT" ? "Accepted" : "Counter-offer"} · {fee(offer.offeredAmountMinor)}
                    </span>
                  </div>
                  <p className="emergency-radar-meta">
                    {typeof offer.distanceKm === "number" ? `${offer.distanceKm.toFixed(1)} km away · ` : ""}
                    Published fee: {fee(offer.publishedAmountMinor)} · Valid until {localTime(offer.expiresAt)}
                  </p>
                  {offer.note && <p className="emergency-inset">“{offer.note}”</p>}
                  <div className="emergency-actions">
                    <button
                      type="button"
                      data-no-loading
                      className="emergency-action"
                      disabled={choosingId !== null}
                      onClick={() => void chooseOffer(offer)}
                    >
                      {choosingId === offer.id ? "Connecting…" : `Accept & start (${fee(offer.offeredAmountMinor)})`}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="emergency-card">
          <h2>Matching online advocates ({advocateCount})</h2>
          {view.candidates.length === 0 ? (
            <div className={requestStyles.notice}>
              <strong>No matching advocates online</strong>
              <p>No online advocate matches this category and mode {centerPoint ? `within ${intake.radiusKm} km` : "in your service area"}.</p>
              {centerPoint && radiusKm < 400 && (
                <button
                  type="button"
                  data-no-loading
                  className="emergency-pill"
                  onClick={() => {
                    const nextKm = radiusKm < 50 ? 50 : radiusKm < 150 ? 150 : 400;
                    setRadiusKm(nextKm);
                    if (isBroadcasting) void startOrUpdateBroadcast(nextKm);
                  }}
                >
                  Expand to {radiusKm < 50 ? 50 : radiusKm < 150 ? 150 : 400} km
                </button>
              )}
            </div>
          ) : (
            <ul className="emergency-roster">
              {view.candidates.map((quote) => (
                <li className="emergency-inset" key={quote.serviceId}>
                  <div className="emergency-radar-head">
                    <div>
                      <h3>{quote.displayName}</h3>
                      <p>{quote.serviceName} · {quote.scope}</p>
                    </div>
                    <strong className="emergency-fee">{fee(quote.amountMinor)}</strong>
                  </div>
                  <p className="emergency-radar-meta">
                    {typeof quote.distanceKm === "number" ? `${quote.distanceKm.toFixed(1)} km away · ` : ""}
                    {quote.durationMinutes} minutes · {quote.locationFresh ? "Live location ON" : "Area match"}
                  </p>
                  <Link
                    className="emergency-exit"
                    href={`${urgentRoot}/lawyers/${quote.lawyerId}?intakeId=${intake.id}&serviceId=${quote.serviceId}`}
                  >
                    Direct request at published fee
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="emergency-card">
        <h2>Live nearby map ({intake.radiusKm} km)</h2>
        <div className="emergency-tracking-legend" style={{ marginBottom: ".65rem" }}>
          <span>● Your pin ({intake.radiusKm} km radius)</span>
          <span>● Online lawyers ({nearbyPins.length})</span>
        </div>
        <LocationMap appearance="dispatch"
          meeting={centerPoint}
          radiusKm={centerPoint ? intake.radiusKm : null}
          nearbyLawyers={nearbyPins}
        />
        {!centerPoint && (
          <p className="emergency-live" role="status" style={{ marginTop: ".65rem" }}>
            Pin your location on <Link href={editUrl}>the location map</Link> to match lawyers within 5–10 km.
          </p>
        )}
      </section>
    </div>
  </>);
}
