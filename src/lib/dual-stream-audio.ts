// ── Dual-Stream Audio Capture with WebSocket Relay ───────────
// Pure utility module — no React dependencies.
// Captures two audio sources in parallel (tab audio + microphone),
// each piped to its own WebSocket connection for deterministic
// transcript labeling (Interviewer / Candidate).
//
// Includes AnalyserNode outputs for VU meters and robust
// AudioContext lifecycle management (resume-on-gesture,
// worklet-load-before-connect, track cleanup on all exit paths).

// ── Constants ────────────────────────────────────────────────

import { getRelayWsUrl } from "@/lib/relay-health";

export const MAX_RECONNECT_ATTEMPTS = 5;
export const RECONNECT_BASE_DELAY_MS = 1000;

// ── Types ────────────────────────────────────────────────────

export type StreamLabel = "Interviewer" | "Candidate";

export interface DualStreamConfig {
  tabAudio: boolean;
  microphone: boolean;
}

export interface DualStreamState {
  tabStream: MediaStream | null;
  micStream: MediaStream | null;
  interviewerWs: WebSocket | null;
  candidateWs: WebSocket | null;
  audioContext: AudioContext | null;
  tabWorklet: AudioWorkletNode | ScriptProcessorNode | null;
  micWorklet: AudioWorkletNode | ScriptProcessorNode | null;
  /** AnalyserNode for tab audio VU meter (Interviewer). */
  tabAnalyser: AnalyserNode | null;
  /** AnalyserNode for mic VU meter (Candidate). */
  micAnalyser: AnalyserNode | null;
  /** Source nodes — need to be disconnected on cleanup. */
  tabSourceNode: MediaStreamAudioSourceNode | null;
  micSourceNode: MediaStreamAudioSourceNode | null;
  /** Original error from getUserMedia if mic capture failed — used for error classification. */
  micCaptureError: DOMException | Error | null;
  /** Original error from getDisplayMedia if tab capture failed — used for error classification. */
  tabCaptureError: DOMException | Error | null;
  /** PCM buffer during reconnect — flushed when WS reconnects. */
  tabAudioBuffer: ArrayBuffer[];
  micAudioBuffer: ArrayBuffer[];
  /** Whether the stream is in a reconnect cycle (WS is down, buffering audio). */
  tabReconnecting: boolean;
  micReconnecting: boolean;
}

export type TranscriptCallback = (
  label: StreamLabel,
  text: string,
  isFinal: boolean,
) => void;

export type StatusCallback = (
  label: StreamLabel,
  state: "offline" | "connecting" | "connected" | "listening" | "error",
) => void;

export type StreamDropCallback = (label: StreamLabel) => void;

/** Called by createWebSocket on close/open so the caller can set reconnecting flags
 *  BEFORE the worklet's next process() call. This prevents the browser from
 *  logging "CLOSING or CLOSED state" errors, which are un-catchable. */
export type WsStateCallback = (label: StreamLabel, state: "open" | "close") => void;

// Re-export for backward compatibility
export { WORKLET_CODE } from "@/lib/shared-audio-worklet";

// ── Internal: Reconnection State ─────────────────────────────

interface ReconnectState {
  attempts: number;
  timer: ReturnType<typeof setTimeout> | null;
  shouldReconnect: boolean;
  replacementWs: WebSocket | null;
}

function createReconnectState(): ReconnectState {
  return { attempts: 0, timer: null, shouldReconnect: true, replacementWs: null };
}

// ── Internal: WebSocket Factory ──────────────────────────────

// Callback type for when a reconnection replaces the WebSocket.
// The caller MUST update their state reference so that the worklet
// sends data on the new socket instead of the old (closed) one.
type OnWsReplaced = (label: StreamLabel, newWs: WebSocket) => void;

function createWebSocket(
  url: string,
  label: StreamLabel,
  onTranscript: TranscriptCallback,
  onStatusChange: StatusCallback,
  onStreamDrop: StreamDropCallback,
  reconnect: ReconnectState,
  sampleRate: number,
  onWsReplaced?: OnWsReplaced,
  onWsState?: WsStateCallback,
): WebSocket | null {
  const createTime = Date.now();
  console.log(`[dual-stream] ${label} creating WebSocket → ${url} (attempt ${reconnect.attempts + 1}/${MAX_RECONNECT_ATTEMPTS + 1}, page protocol: ${typeof window !== "undefined" ? window.location.protocol : "N/A"})`);
  onStatusChange(label, "connecting");

  let ws: WebSocket;
  try {
    ws = new WebSocket(url);
  } catch (err) {
    console.error(`[dual-stream] ${label} WebSocket constructor threw:`, err instanceof Error ? err.message : String(err));
    // Schedule retry — constructor throws mean no onclose will fire, so we
    // must manually continue the reconnect chain.
    const attempts = reconnect.attempts;
    if (attempts < MAX_RECONNECT_ATTEMPTS) {
      const delay = RECONNECT_BASE_DELAY_MS * Math.pow(2, attempts);
      console.log(`[dual-stream] ${label} constructor failed — scheduling retry in ${delay}ms`);
      reconnect.timer = setTimeout(() => {
        reconnect.attempts = attempts + 1;
        createWebSocket(url, label, onTranscript, onStatusChange, onStreamDrop, reconnect, sampleRate, onWsReplaced, onWsState);
      }, delay);
    } else {
      console.error(`[dual-stream] ${label} reconnect exhausted after constructor failures`);
      onStatusChange(label, "error");
    }
    return null;
  }
  ws.binaryType = "arraybuffer";
  console.log(`[dual-stream] ${label} WebSocket created, readyState=${ws.readyState} (CONNECTING=0)`);

  ws.onopen = () => {
    const elapsed = Date.now() - createTime;
    console.log(`[dual-stream] ${label} WebSocket OPEN after ${elapsed}ms (readyState=${ws.readyState})`);
    reconnect.attempts = 0;
    onStatusChange(label, "connected");
    reconnect.replacementWs = ws;
    if (onWsReplaced) onWsReplaced(label, ws);
    // Notify caller that WS is open so reconnecting flag can be cleared
    if (onWsState) onWsState(label, "open");
    // Tell the relay to connect to Deepgram in TRANSCRIBE-ONLY mode.
    // The AI Interview Assistant only needs real-time STT; it must NOT
    // trigger the relay's STT→LLM→TTS agent, which closes the STT stream
    // on every final transcript and interrupts transcription (esp. the
    // Interviewer/tab-audio stream, which produces long final utterances).
    ws.send(JSON.stringify({ type: "start", language: "en", sampleRate, transcribeOnly: true }));
  };

  ws.onmessage = (e: MessageEvent) => {
    if (e.data instanceof ArrayBuffer) return;
    try {
      const msg = JSON.parse(e.data as string) as Record<string, unknown>;

      if (msg.type === "transcript") {
        const text = (msg.text as string) || "";
        const isFinal = msg.is_final as boolean;
        onTranscript(label, text, isFinal);
      }

      if (msg.type === "status") {
        const state = msg.state as string;
        if (state === "listening") {
          onStatusChange(label, "listening");
        } else if (state === "stopped") {
          onStatusChange(label, "connected");
        }
      }

      if (msg.type === "error") {
        console.error(
          `[dual-stream] ${label} relay error:`,
          msg.message,
        );
      }
    } catch {
      // Ignore malformed messages
    }
  };

  ws.onclose = (event: CloseEvent) => {
    const elapsed = Date.now() - createTime;
    console.log(`[dual-stream] ${label} WebSocket CLOSE after ${elapsed}ms (code=${event.code}, reason="${event.reason}", wasClean=${event.wasClean}, readyState=${ws.readyState})`);
    // Signal caller IMMEDIATELY so the worklet stops sending before this
    // socket fully transitions. This prevents the browser's internal
    // "CLOSING or CLOSED state" log which is NOT catchable.
    if (onWsState) onWsState(label, "close");
    if (!reconnect.shouldReconnect) return;

    const attempts = reconnect.attempts;
    if (attempts < MAX_RECONNECT_ATTEMPTS) {
      const delay = RECONNECT_BASE_DELAY_MS * Math.pow(2, attempts);
      console.log(`[dual-stream] ${label} scheduling reconnect in ${delay}ms (attempt ${attempts + 1}/${MAX_RECONNECT_ATTEMPTS})`);
      onStatusChange(label, "connecting");
      reconnect.timer = setTimeout(() => {
        reconnect.attempts = attempts + 1;
        const newWs = createWebSocket(
          url,
          label,
          onTranscript,
          onStatusChange,
          onStreamDrop,
          reconnect,
          sampleRate,
          onWsReplaced,
          onWsState,
        );
        // If the constructor threw, createWebSocket returns null.
        // The onclose/onerror on the failed socket have already fired,
        // so the reconnect chain continues naturally. Do NOT update
        // the state reference with null.
        if (newWs) {
          reconnect.replacementWs = newWs;
          if (onWsReplaced) {
            onWsReplaced(label, newWs);
          }
        } else {
          console.warn(`[dual-stream] ${label} reconnect attempt ${attempts + 1} returned null — will retry on next close event`);
        }
      }, delay);
    } else {
      console.error(`[dual-stream] ${label} reconnect exhausted after ${MAX_RECONNECT_ATTEMPTS} failed attempts — giving up`);
      onStatusChange(label, "error");
      reconnect.attempts = 0;
    }
  };

  ws.onerror = (event: Event) => {
    const elapsed = Date.now() - createTime;
    console.warn(`[dual-stream] ${label} WebSocket ERROR after ${elapsed}ms (readyState=${ws.readyState}, url=${url})`, event);
    onStatusChange(label, "error");
  };

  return ws;
}

// ── Internal: Worklet Factory ────────────────────────────────
// Uses the shared AudioWorklet module (lib/shared-audio-worklet).

import { createAudioWorklet } from "@/lib/shared-audio-worklet";
type OnDataCallback = (data: ArrayBuffer) => void;

function createWorklet(
  ctx: AudioContext,
  source: MediaStreamAudioSourceNode,
  onData: OnDataCallback,
): Promise<AudioWorkletNode | ScriptProcessorNode> {
  return createAudioWorklet(ctx, source, onData);
}

// ── Internal: Track-end monitor ──────────────────────────────

function monitorTrackEnd(
  stream: MediaStream,
  label: StreamLabel,
  onStreamDrop: StreamDropCallback,
): void {
  const tracks = stream.getAudioTracks();
  for (const track of tracks) {
    track.addEventListener("ended", () => {
      console.warn(`[dual-stream] ${label} audio track ended`);
      onStreamDrop(label);
    });
  }
}

// ── Public API ───────────────────────────────────────────────

/**
 * Capture two audio sources in parallel (tab audio + microphone),
 * each piped to its own WebSocket connection for deterministic
 * transcript labeling.
 *
 * Tab audio transcripts are labeled "Interviewer".
 * Microphone transcripts are labeled "Candidate".
 */
export async function captureDualStreams(
  config: DualStreamConfig,
  onTranscript: TranscriptCallback,
  onStatusChange: StatusCallback,
  onStreamDrop: StreamDropCallback,
  preAcquiredDisplayStream?: MediaStream | null,
): Promise<DualStreamState> {
  if (!config.tabAudio && !config.microphone) {
    throw new Error("At least one audio source must be enabled");
  }

  const state: DualStreamState = {
    tabStream: null,
    micStream: null,
    interviewerWs: null,
    candidateWs: null,
    audioContext: null,
    tabWorklet: null,
    micWorklet: null,
    tabAnalyser: null,
    micAnalyser: null,
    tabSourceNode: null,
    micSourceNode: null,
    micCaptureError: null,
    tabCaptureError: null,
    tabAudioBuffer: [],
    micAudioBuffer: [],
    tabReconnecting: false,
    micReconnecting: false,
  };

  // Single AudioContext shared by both streams — created in response to user gesture
  const ctx = new AudioContext({ sampleRate: 16000 });
  state.audioContext = ctx;

  // Resume if suspended (browser autoplay policy — must be in user-gesture context)
  if (ctx.state === "suspended") {
    console.log("[dual-stream] AudioContext suspended, resuming...");
    await ctx.resume();
  }
  console.log(`[dual-stream] AudioContext: ${ctx.sampleRate}Hz, state: ${ctx.state}`);

  if (ctx.state !== "running") {
    console.error("[dual-stream] AudioContext is not running after resume — audio capture will not work. State:", ctx.state);
  }

  let atLeastOneStream = false;

  // ── Tab Audio (Interviewer) ────────────────────────────────
  if (config.tabAudio) {
    try {
      // Use pre-acquired stream if provided (caller already handled getDisplayMedia
      // while user gesture was fresh). Otherwise, call getDisplayMedia now.
      const displayStream = preAcquiredDisplayStream
        || await navigator.mediaDevices.getDisplayMedia({
          audio: true,
          video: { width: 1, height: 1, frameRate: 1 } as MediaTrackConstraints,
        });

      // Stop the tiny video track — we only need audio
      if (!preAcquiredDisplayStream) {
        displayStream.getVideoTracks().forEach((t) => t.stop());
      }

      const audioTracks = displayStream.getAudioTracks();
      console.log(
        `[dual-stream] Tab audio tracks: ${audioTracks.length}`,
        audioTracks.map((t) => ({
          label: t.label,
          muted: t.muted,
          readyState: t.readyState,
        })),
      );

      if (audioTracks.length > 0) {
        const tabStream = new MediaStream(audioTracks);
        state.tabStream = tabStream;

        // Monitor for track end (user stops sharing)
        monitorTrackEnd(tabStream, "Interviewer", onStreamDrop);

        // WebSocket for interviewer
        const interviewerReconnect = createReconnectState();
        const interviewerWs = createWebSocket(
          getRelayWsUrl(),
          "Interviewer",
          onTranscript,
          onStatusChange,
          onStreamDrop,
          interviewerReconnect,
          ctx.sampleRate,
          (_label, newWs) => {
            state.interviewerWs = newWs;
            state.tabReconnecting = false;
            if (state.tabAudioBuffer.length > 0) {
              console.log(`[dual-stream] Flushing ${state.tabAudioBuffer.length} buffered Interviewer chunks after reconnect`);
              for (const chunk of state.tabAudioBuffer) {
                if (newWs.readyState === WebSocket.OPEN) {
                  try { newWs.send(chunk); } catch {}
                }
              }
              state.tabAudioBuffer = [];
            }
          },
          (_label, wsState) => {
            state.tabReconnecting = wsState === "close";
            if (wsState === "close") state.tabAudioBuffer = [];
          },
        );
        state.interviewerWs = interviewerWs;

        // Wire up worklet — send PCM data to interviewer WS
        const tabSource = ctx.createMediaStreamSource(tabStream);
        state.tabSourceNode = tabSource;

        // Create analyser for VU meter
        const tabAnalyser = ctx.createAnalyser();
        tabAnalyser.fftSize = 256;
        tabAnalyser.smoothingTimeConstant = 0.8;
        tabSource.connect(tabAnalyser);
        state.tabAnalyser = tabAnalyser;

        let tabChunkCount = 0;
        let tabByteCount = 0;
        const tabWorklet = await createWorklet(ctx, tabSource, (data) => {
          tabChunkCount++;
          tabByteCount += data.byteLength;
          if (tabChunkCount === 1 || tabChunkCount % 100 === 0) {
            console.log(`[dual-stream] Interviewer PCM: chunk #${tabChunkCount}, bytes=${data.byteLength}, total=${tabByteCount}, wsReady=${state.interviewerWs?.readyState}, reconnecting=${state.tabReconnecting}`);
          }
          const ws = state.interviewerWs;
          if (ws && ws.readyState === WebSocket.OPEN) {
            try { ws.send(data); } catch {
              // TOCTOU race — socket closed between check and send. Mark as
              // reconnecting so subsequent chunks go to the buffer instead.
              state.tabReconnecting = true;
            }
          } else if (state.tabReconnecting && state.tabAudioBuffer.length < 1000) {
            // Buffer during reconnect gap — max ~16s at 16kHz mono 16-bit
            state.tabAudioBuffer.push(data);
          }
        });
        state.tabWorklet = tabWorklet;

        atLeastOneStream = true;
        console.log("[dual-stream] Tab audio (Interviewer) streaming active");
      } else {
        console.warn(
          "[dual-stream] Tab shared but NO audio track — check 'Share tab audio' checkbox",
        );
        onStreamDrop("Interviewer");
      }
    } catch (err) {
      console.warn("[dual-stream] Tab audio capture failed or user cancelled:", err instanceof DOMException ? err.name : (err instanceof Error ? err.name : "unknown"));
      state.tabCaptureError = err instanceof DOMException ? err : (err instanceof Error ? err : new Error(String(err)));
      onStreamDrop("Interviewer");
    }
  }

  // ── Microphone (Candidate) ─────────────────────────────────
  if (config.microphone) {
    try {
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: config.tabAudio,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      console.log(
        `[dual-stream] Mic obtained — tracks: ${micStream.getAudioTracks().length}`,
        micStream.getAudioTracks().map(t => ({
          label: t.label,
          muted: t.muted,
          readyState: t.readyState,
          echoCancellation: t.getSettings().echoCancellation,
          noiseSuppression: t.getSettings().noiseSuppression,
          autoGainControl: t.getSettings().autoGainControl,
        })),
      );

      state.micStream = micStream;

      // Monitor for track end and mute/unmute events
      monitorTrackEnd(micStream, "Candidate", onStreamDrop);
      micStream.getAudioTracks().forEach(track => {
        track.onmute = () => console.warn("[dual-stream] Candidate track muted:", track.label);
        track.onunmute = () => console.log("[dual-stream] Candidate track unmuted:", track.label);
      });

      // WebSocket for candidate
      const candidateReconnect = createReconnectState();
      const candidateWs = createWebSocket(
        getRelayWsUrl(),
        "Candidate",
        onTranscript,
        onStatusChange,
        onStreamDrop,
        candidateReconnect,
        ctx.sampleRate,
        // FIX: Update state reference on reconnection so worklet sends data
        // to the new socket instead of the old (closed) one.
        (_label, newWs) => {
          state.candidateWs = newWs;
          state.micReconnecting = false;
          if (state.micAudioBuffer.length > 0) {
            console.log(`[dual-stream] Flushing ${state.micAudioBuffer.length} buffered Candidate chunks after reconnect`);
            for (const chunk of state.micAudioBuffer) {
              if (newWs.readyState === WebSocket.OPEN) {
                try { newWs.send(chunk); } catch {}
              }
            }
            state.micAudioBuffer = [];
          }
        },
        (_label, wsState) => {
          state.micReconnecting = wsState === "close";
          if (wsState === "close") state.micAudioBuffer = [];
        },
      );
      state.candidateWs = candidateWs;

      // Wire up worklet — send PCM data to candidate WS
      const micSource = ctx.createMediaStreamSource(micStream);
      state.micSourceNode = micSource;

      // Create analyser for VU meter
      const micAnalyser = ctx.createAnalyser();
      micAnalyser.fftSize = 256;
      micAnalyser.smoothingTimeConstant = 0.8;
      micSource.connect(micAnalyser);
      state.micAnalyser = micAnalyser;

      let micChunkCount = 0;
      let micByteCount = 0;
      const micWorklet = await createWorklet(ctx, micSource, (data) => {
        micChunkCount++;
        micByteCount += data.byteLength;
        if (micChunkCount === 1 || micChunkCount % 100 === 0) {
          console.log(`[dual-stream] Candidate PCM: chunk #${micChunkCount}, bytes=${data.byteLength}, total=${micByteCount}, wsReady=${state.candidateWs?.readyState}, reconnecting=${state.micReconnecting}`);
        }
        const ws = state.candidateWs;
        if (ws && ws.readyState === WebSocket.OPEN) {
          try { ws.send(data); } catch {
            state.micReconnecting = true;
          }
        } else if (state.micReconnecting && state.micAudioBuffer.length < 1000) {
          state.micAudioBuffer.push(data);
        }
      });
      state.micWorklet = micWorklet;

      atLeastOneStream = true;
      console.log("[dual-stream] Microphone (Candidate) streaming active");
    } catch (err) {
      console.warn("[dual-stream] Microphone capture failed:", err instanceof DOMException ? `${err.name}: ${err.message}` : (err instanceof Error ? err.message : String(err)));
      state.micCaptureError = err instanceof DOMException ? err : (err instanceof Error ? err : new Error(String(err)));
      onStreamDrop("Candidate");
    }
  }

  // ── Validate at least one stream was captured ──────────────
  if (!atLeastOneStream) {
    ctx.close();
    state.audioContext = null;
    // Include the original errors in the thrown message so callers can classify them
    const micErrName = state.micCaptureError ? (state.micCaptureError instanceof DOMException ? state.micCaptureError.name : state.micCaptureError.name) : "none";
    const tabErrName = state.tabCaptureError ? (state.tabCaptureError instanceof DOMException ? state.tabCaptureError.name : state.tabCaptureError.name) : "none";
    const err = new Error(
      `No audio source available. Mic error: ${micErrName}. Tab error: ${tabErrName}. Please enable tab audio sharing or microphone access.`,
    );
    err.name = "NoAudioSourceError";
    throw err;
  }

  return state;
}

/**
 * Stop both audio streams, disconnect worklets, close WebSockets,
 * and shut down the AudioContext.
 */
export function stopDualStreams(state: DualStreamState): void {
  // Disconnect source nodes (removes analyser connections too)
  if (state.tabSourceNode) {
    try { state.tabSourceNode.disconnect(); } catch { /* already disconnected */ }
    state.tabSourceNode = null;
  }
  if (state.micSourceNode) {
    try { state.micSourceNode.disconnect(); } catch { /* already disconnected */ }
    state.micSourceNode = null;
  }

  // Disconnect worklets
  if (state.tabWorklet) {
    try {
      state.tabWorklet.disconnect();
    } catch {
      // Already disconnected
    }
    state.tabWorklet = null;
  }
  if (state.micWorklet) {
    try {
      state.micWorklet.disconnect();
    } catch {
      // Already disconnected
    }
    state.micWorklet = null;
  }

  // Clear analyser refs (they were connected to source nodes, now disconnected)
  state.tabAnalyser = null;
  state.micAnalyser = null;

  // Stop all audio tracks (including mute/unmute listeners)
  if (state.tabStream) {
    state.tabStream.getTracks().forEach((t) => {
      t.onmute = null;
      t.onunmute = null;
      t.onended = null;
      t.stop();
    });
    state.tabStream = null;
  }
  if (state.micStream) {
    state.micStream.getTracks().forEach((t) => {
      t.onmute = null;
      t.onunmute = null;
      t.onended = null;
      t.stop();
    });
    state.micStream = null;
  }

  // Send stop + close WebSockets
  const closeWs = (ws: WebSocket | null): WebSocket | null => {
    if (ws) {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "stop" }));
        }
        ws.close();
      } catch {
        // Ignore close errors
      }
    }
    return null;
  };

  state.interviewerWs = closeWs(state.interviewerWs);
  state.candidateWs = closeWs(state.candidateWs);

  // Close AudioContext
  if (state.audioContext) {
    state.audioContext.close().catch(() => {
      // Ignore close errors
    });
    state.audioContext = null;
  }
}

/**
 * Send PCM audio data on the appropriate WebSocket for the given
 * stream label.
 */
export function sendAudioOnStream(
  state: DualStreamState,
  label: StreamLabel,
  data: ArrayBuffer,
): void {
  const ws =
    label === "Interviewer" ? state.interviewerWs : state.candidateWs;
  if (ws && ws.readyState === WebSocket.OPEN) {
    try { ws.send(data); } catch { /* TOCTOU race — socket closed between check and send */ }
  }
}

/**
 * Check if the WebSocket for the given label is open and ready.
 */
export function isStreamConnected(
  state: DualStreamState,
  label: StreamLabel,
): boolean {
  const ws =
    label === "Interviewer" ? state.interviewerWs : state.candidateWs;
  return ws !== null && ws.readyState === WebSocket.OPEN;
}
