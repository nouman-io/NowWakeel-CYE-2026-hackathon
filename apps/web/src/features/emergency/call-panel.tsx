"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { urgentCallEvent, urgentConnectedEvent, urgentSignal } from "./events";

type Mode = "voice" | "video";
type Call = { id: string; mode: Mode; state: string; incoming: boolean; participant: string; version: number };
type Signal = { cursor: number; kind: "offer" | "answer" | "ice"; payload: string };
const mediaStates = new Set(["connecting", "connected", "reconnecting"]);
const ended = new Set(["ended", "failed", "missed", "rejected"]);

const configuredIceServers: RTCIceServer[] = (process.env.NEXT_PUBLIC_WEBRTC_STUN_URLS ?? "")
  .split(",")
  .map((url) => url.trim())
  .filter((url) => /^stuns?:/.test(url))
  .map((urls) => ({ urls }));

const defaultStunServers: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
  { urls: "stun:stun.cloudflare.com:3478" },
];

const seenStun = new Set<string>();
const iceServers: RTCIceServer[] = [...configuredIceServers, ...defaultStunServers].filter((server) => {
  const key = Array.isArray(server.urls) ? server.urls.join(",") : server.urls;
  if (seenStun.has(key)) return false;
  seenStun.add(key);
  return true;
});

class CallApiError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
  }
}

async function callApi<T>(base: string, path = "", method = "GET", body?: object, keepalive = false): Promise<T> {
  const response = await fetch(base + path, {
    method,
    keepalive,
    cache: "no-store",
    signal: AbortSignal.timeout(9000),
    ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new CallApiError(
      result?.code === "CALL_ALREADY_ACTIVE"
        ? "Syncing active call for this request…"
        : result?.code === "CALL_ENGAGEMENT_UNAVAILABLE"
          ? "Calling is unavailable because this request is no longer active."
          : result?.code === "CALL_RATE_LIMIT"
            ? "Too many calls. Wait a minute and try again."
            : result?.code === "CALL_STATE_CONFLICT"
              ? "Call status updated. Refreshing…"
              : response.status === 401 || response.status === 403
                ? "Call access ended. Check your session."
                : "Call service unavailable or the call state changed.",
      response.status,
      result?.code,
    );
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}

function mediaError(error: unknown) {
  const name = (error as Error).name;
  if (name === "NotAllowedError") return "Please allow microphone and camera access in your browser to join the call.";
  if (name === "NotFoundError" || name === "NotReadableError") return "A required microphone or camera is unavailable.";
  if (name === "OperationError" || name === "InvalidStateError") return "Media negotiation failed. End the call and try again.";
  return (error as Error).message;
}

function formatDuration(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function CallPanel({ requestId, mode }: { requestId: string; mode: Mode }) {
  const base = `/api/emergency-calls/${requestId}`;
  const [call, setCall] = useState<Call | null>(null);
  const [local, setLocal] = useState<MediaStream | null>(null);
  const [remote, setRemote] = useState<MediaStream | null>(null);
  const [relay, setRelay] = useState<RTCIceServer[]>([]);
  const [link, setLink] = useState("idle");
  const [elapsed, setElapsed] = useState(0);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [inactiveRequest, setInactiveRequest] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [camera, setCamera] = useState(true);
  const current = useRef<Call | null>(null);
  const devices = useRef<MediaStream | null>(null);
  const connection = useRef<RTCPeerConnection | null>(null);
  const mounted = useRef(false);
  const refreshCallRef = useRef<(() => Promise<void>) | null>(null);
  const localView = useRef<HTMLVideoElement>(null);
  const remoteView = useRef<HTMLVideoElement>(null);
  const audioView = useRef<HTMLAudioElement>(null);

  const activeMode: Mode = call?.mode ?? mode;

  const release = useCallback(() => {
    const peer = connection.current;
    connection.current = null;
    peer?.close();
    devices.current?.getTracks().forEach((track) => track.stop());
    devices.current = null;
  }, []);

  const apply = useCallback(
    (next: Call | null) => {
      const old = current.current;
      if (!next && old) return;
      if (next && old?.id === next.id && old.version > next.version) return;
      current.current = next;
      setCall(next);
      if (!next || ended.has(next.state)) {
        release();
        setLocal(null);
        setRemote(null);
        setLink("idle");
        setAudioBlocked(false);
      }
    },
    [release],
  );

  useEffect(() => {
    mounted.current = true;
    let alive = true,
      pending = false,
      queued = false,
      unavailable = false;
    let recheck: number | undefined;
    const disconnect = () => {
      release();
      setLocal(null);
      setRemote(null);
      setLink("disconnected");
    };
    async function refresh() {
      if (!alive || unavailable) return;
      if (pending) {
        queued = true;
        return;
      }
      pending = true;
      try {
        const next = await callApi<Call | null>(base);
        if (alive) {
          if (recheck !== undefined) {
            window.clearTimeout(recheck);
            recheck = undefined;
            setError("");
            if (connection.current?.connectionState === "connected") setLink("connected");
          }
          apply(next);
        }
      } catch (failure) {
        if (!alive) return;
        if (failure instanceof CallApiError && failure.code === "CALL_ENGAGEMENT_UNAVAILABLE") {
          unavailable = true;
          apply(null);
          setInactiveRequest(requestId);
          setError(failure.message);
          return;
        }
        setError(mediaError(failure));
        if (failure instanceof CallApiError && [401, 403, 404, 409].includes(failure.status)) disconnect();
        else if (connection.current && recheck === undefined) {
          setLink("reconnecting");
          recheck = window.setTimeout(disconnect, 15000);
        }
      } finally {
        pending = false;
        if (queued) {
          queued = false;
          void refresh();
        }
      }
    }
    refreshCallRef.current = refresh;
    const receive = (event: Event) => {
      if (urgentSignal((event as CustomEvent<unknown>).detail)?.requestId === requestId) void refresh();
    };
    const recover = () => void refresh();
    const leave = () => {
      if (devices.current && current.current && !ended.has(current.current.state)) {
        void callApi(base, "/end", "POST", { callId: current.current.id }, true).catch(() => {});
      }
      release();
    };
    const timer = window.setInterval(recover, 2500);
    window.addEventListener(urgentCallEvent, receive);
    window.addEventListener(urgentConnectedEvent, recover);
    window.addEventListener("online", recover);
    window.addEventListener("pagehide", leave);
    void refresh();
    return () => {
      mounted.current = false;
      alive = false;
      refreshCallRef.current = null;
      window.clearInterval(timer);
      window.clearTimeout(recheck);
      leave();
      window.removeEventListener(urgentCallEvent, receive);
      window.removeEventListener(urgentConnectedEvent, recover);
      window.removeEventListener("online", recover);
      window.removeEventListener("pagehide", leave);
    };
  }, [base, requestId, apply, release]);

  const sessionId = call && mediaStates.has(call.state) ? call.id : null;
  const incoming = call?.incoming;

  useEffect(() => {
    if (link !== "connected" || !sessionId) {
      return;
    }
    const startedAt = Date.now();
    const tick = window.setInterval(() => {
      setElapsed(Math.max(1, Math.floor((Date.now() - startedAt) / 1000)));
    }, 1000);
    return () => {
      window.clearInterval(tick);
      setElapsed(0);
    };
  }, [link, sessionId]);

  useEffect(() => {
    if (!sessionId || !local) return;
    const peer = new RTCPeerConnection({
      iceServers: [...iceServers, ...relay],
      iceCandidatePoolSize: 4,
      bundlePolicy: "max-bundle",
      rtcpMuxPolicy: "require",
    });
    connection.current = peer;
    let alive = true,
      cursor = 0,
      pending = false,
      restarted = false;
    let recovery: number | undefined;
    const buffered: RTCIceCandidateInit[] = [];
    let outgoing = Promise.resolve();
    const send = (kind: Signal["kind"], payload: string) => {
      const messageId = crypto.randomUUID();
      const task = outgoing.catch(() => undefined).then(async () => {
        if (alive) await callApi(base, "/signals", "PUT", { callId: sessionId, messageId, kind, payload });
      });
      outgoing = task.catch(() => undefined);
      return task;
    };
    const report = (state: string) => void callApi(base, "/link", "PUT", { callId: sessionId, state }).catch(() => {});
    const fail = (failure: unknown) => {
      if (!alive) return;
      if (failure instanceof CallApiError && failure.status === 409) {
        void refreshCallRef.current?.();
        return;
      }
      setError(mediaError(failure));
      setLink("failed");
      report("failed");
      release();
      setLocal(null);
      setRemote(null);
    };
    const offer = async (restart = false) => {
      const sdp = await peer.createOffer({ iceRestart: restart });
      await peer.setLocalDescription(sdp);
      await send("offer", sdp.sdp ?? "");
    };
    peer.onicecandidate = ({ candidate }) => {
      if (candidate?.candidate) {
        void send("ice", JSON.stringify(candidate.toJSON())).catch(() => {});
      }
    };
    const received = new MediaStream();
    peer.ontrack = ({ track }) => {
      received.addTrack(track);
      setRemote(new MediaStream(received.getTracks()));
    };
    const syncPeerHealth = () => {
      if (!alive || connection.current !== peer) return;
      const conn = peer.connectionState;
      const ice = peer.iceConnectionState;
      if (conn === "connected" || ice === "connected" || ice === "completed") {
        window.clearTimeout(recovery);
        recovery = undefined;
        restarted = false;
        setError("");
        setNotice("");
        setLink("connected");
        report("connected");
      } else if (conn === "disconnected" || conn === "failed" || ice === "disconnected" || ice === "failed") {
        setLink("reconnecting");
        report("reconnecting");
        if (!incoming && !restarted && peer.signalingState === "stable") {
          restarted = true;
          void offer(true).catch(() => {});
        }
        if (recovery === undefined) {
          const msg =
            relay.length === 0
              ? "Direct audio connection was blocked by network NAT/firewall (no TURN relay server configured in Heroku)."
              : "The peer audio connection could not recover.";
          recovery = window.setTimeout(() => {
            if (!alive || connection.current !== peer) return;
            const latestConn = peer.connectionState;
            const latestIce = peer.iceConnectionState;
            if (latestConn === "connected" || latestIce === "connected" || latestIce === "completed") return;
            if (latestConn === "failed" || latestIce === "failed" || !peer.remoteDescription || relay.length === 0) {
              fail(Error(msg));
            }
          }, 35000);
        }
      }
    };
    peer.onconnectionstatechange = syncPeerHealth;
    peer.oniceconnectionstatechange = syncPeerHealth;
    local.getTracks().forEach((track) => peer.addTrack(track, local));
    const refresh = async () => {
      if (!alive || pending) return;
      pending = true;
      try {
        const signals = await callApi<Signal[]>(base, `/signals?callId=${sessionId}&after=${cursor}`);
        for (const message of signals) {
          if (!alive) return;
          cursor = Math.max(cursor, message.cursor);
          if (message.kind === "ice") {
            const candidate = JSON.parse(message.payload) as RTCIceCandidateInit;
            if (peer.remoteDescription) {
              await peer.addIceCandidate(candidate).catch(() => {});
            } else buffered.push(candidate);
          } else if (message.kind === "answer") {
            if (peer.signalingState !== "have-local-offer") continue;
            await peer.setRemoteDescription(new RTCSessionDescription({ type: "answer", sdp: message.payload }));
            for (const candidate of buffered.splice(0)) {
              await peer.addIceCandidate(candidate).catch(() => {});
            }
          } else {
            if (peer.signalingState === "have-local-offer") {
              await peer.setLocalDescription({ type: "rollback" }).catch(() => {});
            }
            await peer.setRemoteDescription(new RTCSessionDescription({ type: "offer", sdp: message.payload }));
            for (const candidate of buffered.splice(0)) {
              await peer.addIceCandidate(candidate).catch(() => {});
            }
            const answer = await peer.createAnswer();
            await peer.setLocalDescription(answer);
            await send("answer", answer.sdp ?? "");
          }
        }
      } catch (failure) {
        if (!alive) return;
        if (failure instanceof CallApiError && failure.status === 409) {
          void refreshCallRef.current?.();
          return;
        }
        setError(mediaError(failure));
      } finally {
        pending = false;
      }
    };
    const receivedSignal = (event: Event) => {
      if (urgentSignal((event as CustomEvent<unknown>).detail)?.requestId === requestId) void refresh();
    };
    const recover = () => void refresh();
    window.addEventListener(urgentCallEvent, receivedSignal);
    window.addEventListener(urgentConnectedEvent, recover);
    const timer = window.setInterval(recover, 1300);
    const connectWatchdog = window.setTimeout(() => {
      if (!alive || connection.current !== peer) return;
      if (peer.connectionState === "connected" || peer.iceConnectionState === "connected" || peer.iceConnectionState === "completed") return;
      if (!peer.remoteDescription) {
        setNotice("Waiting for the other participant's device to respond…");
        if (!incoming && !restarted && peer.signalingState === "stable") {
          restarted = true;
          void offer(true).catch(() => {});
        }
      } else if (relay.length === 0) {
        setNotice("Trying direct peer audio — cross-network mobile calls require WEBRTC_TURN_URLS on Heroku.");
      }
    }, 15000);
    if (!incoming) void offer().catch(fail);
    void refresh();
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.clearTimeout(connectWatchdog);
      window.clearTimeout(recovery);
      peer.close();
      window.removeEventListener(urgentCallEvent, receivedSignal);
      window.removeEventListener(urgentConnectedEvent, recover);
      if (connection.current === peer) connection.current = null;
    };
  }, [base, incoming, local, requestId, sessionId, release, relay]);

  useEffect(() => {
    if (localView.current) localView.current.srcObject = local;
    if (remoteView.current) {
      remoteView.current.srcObject = remote;
      if (remote) {
        void remoteView.current.play().catch(() => setAudioBlocked(true));
      }
    }
    if (audioView.current) {
      audioView.current.muted = false;
      audioView.current.volume = 1;
      audioView.current.srcObject = remote;
      if (remote) {
        void audioView.current
          .play()
          .then(() => setAudioBlocked(false))
          .catch(() => setAudioBlocked(true));
      }
    }
  }, [local, remote]);

  async function acquireMedia(callMode: Mode): Promise<{ stream: MediaStream; videoEnabled: boolean }> {
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) {
      throw Error("Calls require a supported browser and HTTPS or localhost.");
    }
    const audioConstraints: MediaTrackConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    };
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints, video: callMode === "video" });
      return { stream, videoEnabled: callMode === "video" && stream.getVideoTracks().length > 0 };
    } catch (failure) {
      const errName = (failure as Error).name;
      if (callMode === "video" && (errName === "NotFoundError" || errName === "NotReadableError" || errName === "OverconstrainedError")) {
        const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints, video: false });
        setNotice("Camera unavailable — joined with audio only.");
        return { stream: audioOnly, videoEnabled: false };
      }
      throw failure;
    }
  }

  async function operate(action: "session" | "accept" | "reject" | "end", selectedMode?: Mode) {
    const requestedMode: Mode = action === "session" ? (selectedMode ?? mode) : activeMode;
    setBusy(true);
    setError("");
    setNotice("");
    setAudioBlocked(false);
    try {
      if (action === "session" || action === "accept") {
        const [servers, acquired] = await Promise.all([callApi<RTCIceServer[]>(base, "/relay"), acquireMedia(requestedMode)]);
        if (!mounted.current) {
          acquired.stream.getTracks().forEach((track) => track.stop());
          return;
        }
        setRelay(servers);
        devices.current = acquired.stream;
        setLocal(acquired.stream);
        setMuted(false);
        setCamera(acquired.videoEnabled);
        setLink("connecting");
      }
      if (action === "end") {
        release();
        setLocal(null);
        setRemote(null);
        setLink("idle");
      }
      const payload =
        action === "session" ? { mode: requestedMode, attemptId: crypto.randomUUID() } : { callId: current.current?.id };
      const result = await callApi<Call>(base, `/${action}`, "POST", payload);
      if (mounted.current) apply(result);
      else if (action === "session" || action === "accept") {
        await callApi(base, "/end", "POST", { callId: result.id }, true).catch(() => {});
      }
    } catch (failure) {
      if (action === "session" || action === "accept") {
        release();
        setLocal(null);
        setRemote(null);
        setLink("idle");
      }
      if (
        failure instanceof CallApiError &&
        (failure.code === "CALL_ALREADY_ACTIVE" || failure.code === "CALL_STATE_CONFLICT" || failure.status === 409)
      ) {
        await refreshCallRef.current?.();
        setNotice(
          failure.code === "CALL_ALREADY_ACTIVE"
            ? "An active or incoming call is already open — synced below."
            : "Call status updated.",
        );
      } else {
        setError(mediaError(failure));
      }
    } finally {
      setBusy(false);
    }
  }

  async function switchCamera() {
    const old = local?.getVideoTracks()[0];
    if (!old || !local) return;
    let replacement: MediaStreamTrack | undefined;
    try {
      const cameras = (await navigator.mediaDevices.enumerateDevices()).filter((device) => device.kind === "videoinput");
      if (cameras.length < 2) throw Error("A second camera is unavailable.");
      const index = cameras.findIndex((device) => device.deviceId === old.getSettings().deviceId);
      replacement = (
        await navigator.mediaDevices.getUserMedia({
          video: { deviceId: { exact: cameras[(index + 1) % cameras.length].deviceId } },
          audio: false,
        })
      ).getVideoTracks()[0];
      if (devices.current !== local) {
        replacement.stop();
        return;
      }
      replacement.enabled = camera;
      const sender = connection.current?.getSenders().find((item) => item.track === old);
      if (sender) await sender.replaceTrack(replacement);
      if (devices.current !== local) {
        replacement.stop();
        return;
      }
      local.removeTrack(old);
      local.addTrack(replacement);
      old.stop();
      if (localView.current) localView.current.srcObject = local;
    } catch (failure) {
      replacement?.stop();
      setError(mediaError(failure));
    }
  }

  const ringing = call?.state === "ringing";
  const active = !!call && mediaStates.has(call.state);
  const idle = !call || ended.has(call.state);
  const statusBadge = active
    ? link === "connected"
      ? `Live · ${formatDuration(elapsed)}`
      : link === "reconnecting"
        ? "Reconnecting"
        : "Connecting"
    : ringing
      ? call.incoming
        ? "Incoming call"
        : "Ringing"
      : call && ended.has(call.state)
        ? `Call ${call.state}`
        : "Ready";

  return (
    <section className="call-studio" aria-label="Emergency call">
      <div className="call-studio-header">
        <div>
          <span className="call-studio-eyebrow">Encrypted Consultation</span>
          <h2>{activeMode === "video" ? "Video & Audio Consultation" : "Audio Consultation"}</h2>
          {call && <p className="call-studio-participant">{call.participant}</p>}
        </div>
        <span
          className={`call-status-chip${active && link === "connected" ? " call-status-chip--live" : ringing ? " call-status-chip--ringing" : ""}`}
          role="status"
        >
          {statusBadge}
        </span>
      </div>

      {ringing && call.incoming && (
        <div className="call-incoming-banner" role="status">
          <div>
            <strong>{call.participant}</strong>
            <span> is calling you ({activeMode === "video" ? "Video" : "Audio"})</span>
          </div>
          <div className="call-incoming-actions">
            <button type="button" data-no-loading className="call-btn call-btn--accept" disabled={busy} onClick={() => void operate("accept")}>
              Accept {activeMode === "video" ? "video" : "audio"} call
            </button>
            <button type="button" data-no-loading className="call-btn call-btn--decline" disabled={busy} onClick={() => void operate("reject")}>
              Decline
            </button>
          </div>
        </div>
      )}

      {ringing && !call.incoming && (
        <div className="call-ringing-banner" role="status">
          <span>Calling {call.participant}… Waiting for acceptance.</span>
          <button type="button" data-no-loading className="call-btn call-btn--decline" disabled={busy} onClick={() => void operate("end")}>
            Cancel call
          </button>
        </div>
      )}

      {active && !local && (
        <p className="call-notice" role="status">
          Call session is open in another window or awaiting media. End the call to start fresh.
        </p>
      )}
      {audioBlocked && (
        <div className="call-incoming-banner" role="status">
          <span>Browser paused audio playback.</span>
          <button
            type="button"
            data-no-loading
            className="call-btn call-btn--accept"
            onClick={() => {
              void (activeMode === "video" ? remoteView.current : audioView.current)
                ?.play()
                .then(() => setAudioBlocked(false))
                .catch(() => {});
            }}
          >
            Tap to enable audio
          </button>
        </div>
      )}
      {notice && <p className="call-notice" role="status">{notice}</p>}
      {error && <p className="call-alert" role="alert">{error}</p>}

      {(active || local || remote) && (
        <div className="call-stage">
          {activeMode === "video" ? (
            <>
              <video ref={remoteView} autoPlay playsInline className="call-remote-video" aria-label="Remote video and audio" />
              {!remote && (
                <div className="call-stage-waiting">
                  <span>{link === "connected" ? "Connected — waiting for video stream…" : "Connecting encrypted video…"}</span>
                </div>
              )}
              {local && <video ref={localView} autoPlay muted playsInline className="call-local-pip" aria-label="Local camera preview" />}
            </>
          ) : (
            <div className="call-voice-stage">
              <div className={`call-voice-avatar${link === "connected" ? " call-voice-avatar--live" : ""}`}>
                {call?.participant?.slice(0, 1).toUpperCase() || "W"}
              </div>
              <strong>{call?.participant ?? "Audio Consultation"}</strong>
              <span>
                {link === "connected"
                  ? `Audio connected · ${formatDuration(elapsed)}`
                  : link === "reconnecting"
                    ? "Reconnecting audio…"
                    : "Connecting encrypted audio…"}
              </span>
              <audio ref={audioView} autoPlay playsInline className="call-audio-element" aria-label="Remote audio" />
            </div>
          )}
        </div>
      )}

      <div className="call-controls">
        {idle && (
          <>
            <button
              type="button"
              data-no-loading
              className="call-btn call-btn--primary"
              disabled={busy || inactiveRequest === requestId}
              onClick={() => void operate("session", mode)}
            >
              {mode === "video" ? "Start video call" : "Start audio call"}
            </button>
            {mode === "video" && (
              <button
                type="button"
                data-no-loading
                className="call-btn"
                disabled={busy || inactiveRequest === requestId}
                onClick={() => void operate("session", "voice")}
              >
                Audio call only
              </button>
            )}
          </>
        )}
        {local && (
          <>
            <button
              type="button"
              data-no-loading
              className={`call-btn${muted ? " call-btn--warn" : ""}`}
              onClick={() => {
                local.getAudioTracks().forEach((track) => {
                  track.enabled = muted;
                });
                setMuted(!muted);
              }}
            >
              {muted ? "Unmute mic" : "Mute mic"}
            </button>
            {activeMode === "video" && local.getVideoTracks().length > 0 && (
              <>
                <button
                  type="button"
                  data-no-loading
                  className={`call-btn${!camera ? " call-btn--warn" : ""}`}
                  onClick={() => {
                    local.getVideoTracks().forEach((track) => {
                      track.enabled = !camera;
                    });
                    setCamera(!camera);
                  }}
                >
                  {camera ? "Camera off" : "Camera on"}
                </button>
                <button type="button" data-no-loading className="call-btn" onClick={() => void switchCamera()}>
                  Switch camera
                </button>
              </>
            )}
          </>
        )}
        {active && (
          <button type="button" data-no-loading className="call-btn call-btn--decline" disabled={busy} onClick={() => void operate("end")}>
            End call
          </button>
        )}
      </div>
    </section>
  );
}
