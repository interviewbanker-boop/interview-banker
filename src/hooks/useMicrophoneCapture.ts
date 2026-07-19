// ── useMicrophoneCapture ──────────────────────────────────
// Shared React hook for reliable microphone capture.
// Used by the AI Assistant (AssistantLiveCoach) and
// InterviewRecorder (classifyMicError helpers).
//
// Handles: permission state detection, full error logging,
// device enumeration, track cleanup on all exit paths,
// VU meter analyser node, and AudioContext lifecycle.
//
// Key design decisions:
// - Permission is NEVER persisted/stale — always re-derived
//   from live navigator.permissions.query or getUserMedia result.
// - permissions.onchange listener auto-updates UI when the user
//   changes permission via browser site settings — no reload needed.
// - Error classification branches by actual error.name, not a
//   blanket "denied" flag.

import { useState, useRef, useCallback, useEffect } from "react";

// ── Types ────────────────────────────────────────────────

export type MicPermissionState = "unknown" | "granted" | "denied" | "prompt";

export interface MicCaptureError {
  type: "NotAllowedError" | "NotReadableError" | "NotFoundError" | "OverconstrainedError" | "AbortError" | "SecurityError" | "UnknownError";
  message: string;
  recoveryHint: string;
}

export interface MicDeviceInfo {
  deviceId: string;
  label: string;
  kind: MediaDeviceKind;
}

export interface MicCaptureState {
  /** Current permission state — always re-derived from live checks, never stale. */
  permission: MicPermissionState;
  /** Active mic stream, or null. */
  stream: MediaStream | null;
  /** The AudioContext owning the analyser. Caller should NOT close this — use release(). */
  audioContext: AudioContext | null;
  /** AnalyserNode for VU meter — connected to the mic source. */
  analyserNode: AnalyserNode | null;
  /** Available input devices. */
  devices: MicDeviceInfo[];
  /** Last error, or null. */
  error: MicCaptureError | null;
  /** Whether capture is currently active. */
  isActive: boolean;
  /** Track mute state (browser fires track.onmute when input is interrupted). */
  trackMuted: boolean;
}

export interface UseMicrophoneCaptureReturn extends MicCaptureState {
  /** Request microphone access and start capture. Tied to user gesture. */
  requestMic: (constraints?: MediaTrackConstraints) => Promise<MediaStream | null>;
  /** Release the mic stream and clean up all resources. */
  release: () => void;
  /** Refresh the device list. */
  refreshDevices: () => Promise<void>;
  /** Clear the current error and re-check permission state. */
  clearError: () => void;
  /** Re-check browser permission state live. Call on Retry click. */
  checkPermissionLive: () => Promise<MicPermissionState>;
  /** Retry mic acquisition — clears error, re-checks permission, calls getUserMedia. */
  retry: (constraints?: MediaTrackConstraints) => Promise<MediaStream | null>;
}

// ── Error classification ─────────────────────────────────
// Branches by actual error.name — NOT a blanket "denied" flag.

export function classifyMicError(err: unknown): MicCaptureError {
  if (err instanceof DOMException || (err instanceof Error && err.name in { NotAllowedError: 1, NotReadableError: 1, NotFoundError: 1, OverconstrainedError: 1, AbortError: 1, SecurityError: 1 })) {
    const name = err instanceof DOMException ? err.name : (err as Error).name;
    const msg = err instanceof DOMException ? err.message : (err as Error).message;

    switch (name) {
      case "NotAllowedError":
        return {
          type: "NotAllowedError",
          message: msg || "Microphone permission denied",
          recoveryHint: "Allow microphone access in your browser settings (click the lock/icon in the address bar → Microphone → Allow).",
        };
      case "NotReadableError":
      case "TrackStartError":
        return {
          type: "NotReadableError",
          message: msg || "Microphone is in use by another application",
          recoveryHint: "Close other apps or browser tabs that may be using the microphone, then try again.",
        };
      case "NotFoundError":
        return {
          type: "NotFoundError",
          message: msg || "No microphone device found",
          recoveryHint: "Connect a microphone and ensure it's set as the default input device in your system settings.",
        };
      case "OverconstrainedError":
        return {
          type: "OverconstrainedError",
          message: msg || "Microphone cannot satisfy the requested audio constraints",
          recoveryHint: "This may be a browser or device limitation. Try using a different microphone or browser.",
        };
      case "SecurityError":
        return {
          type: "SecurityError",
          message: msg || "Microphone access blocked by security policy",
          recoveryHint: "This can happen on insecure (non-HTTPS) contexts. Ensure you're accessing the site via HTTPS or localhost.",
        };
      case "AbortError":
        return {
          type: "AbortError",
          message: msg || "Microphone request was aborted",
          recoveryHint: "This can happen if the page navigates away during permission prompt. Try again.",
        };
    }
  }

  return {
    type: "UnknownError",
    message: err instanceof Error ? err.message : String(err),
    recoveryHint: "An unexpected error occurred. Try reloading the page or using a different browser.",
  };
}

// ── Hook ─────────────────────────────────────────────────

export function useMicrophoneCapture(): UseMicrophoneCaptureReturn {
  const [permission, setPermission] = useState<MicPermissionState>("unknown");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const [devices, setDevices] = useState<MicDeviceInfo[]>([]);
  const [error, setError] = useState<MicCaptureError | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [trackMuted, setTrackMuted] = useState(false);

  // Refs for cleanup
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  // Store the PermissionStatus object so we can update onchange
  const permStatusRef = useRef<PermissionStatus | null>(null);
  // Ref for logging previous permission state without adding it to dep array
  const permissionRef = useRef<MicPermissionState>("unknown");

  // ── Sync refs ──────────────────────────────────────────
  useEffect(() => { streamRef.current = stream; }, [stream]);
  useEffect(() => { audioCtxRef.current = audioContext; }, [audioContext]);
  useEffect(() => { analyserRef.current = analyserNode; }, [analyserNode]);
  useEffect(() => { permissionRef.current = permission; }, [permission]);

  // ── Refresh device list ────────────────────────────────
  const refreshDevices = useCallback(async () => {
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const micDevices = allDevices
        .filter(d => d.kind === "audioinput")
        .map(d => ({ deviceId: d.deviceId, label: d.label || `Microphone (${d.deviceId.slice(0, 8)})`, kind: d.kind }));
      setDevices(micDevices);
      console.log("[useMicrophoneCapture] Devices:", micDevices.length, micDevices.map(d => d.label));
    } catch (e) {
      console.warn("[useMicrophoneCapture] enumerateDevices failed:", e instanceof Error ? e.message : String(e));
    }
  }, []);

  // ── Check permission state (live) ──────────────────────
  // Always re-queries the browser. Returns the current state.
  // Also sets up the onchange listener for live reactivity.
  // NOTE: Uses permissionRef (not the permission state) for logging to
  // avoid re-creating this callback on every permission change, which
  // would re-trigger the mount useEffect and cause a render loop.
  const checkPermissionLive = useCallback(async (): Promise<MicPermissionState> => {
    try {
      const result = await navigator.permissions.query({ name: "microphone" as PermissionName });
      const state = result.state as MicPermissionState;

      // Log ground truth vs our current state for diagnostics
      console.log("[useMicrophoneCapture] Permission ground truth:", state, "(our state was:", permissionRef.current, ")");

      setPermission(state);
      permStatusRef.current = result;

      // Set up onchange listener — fires automatically when user changes
      // permission via browser site settings, no reload needed.
      result.onchange = () => {
        const newState = result.state as MicPermissionState;
        console.log("[useMicrophoneCapture] Permission changed via onchange:", newState, "(was:", permissionRef.current, ")");
        setPermission(newState);

        // If permission was previously denied but is now granted/prompt,
        // clear the stale error — the user has fixed the issue.
        if (newState !== "denied") {
          setError(prev => {
            if (prev && prev.type === "NotAllowedError") {
              console.log("[useMicrophoneCapture] Clearing stale NotAllowedError — permission is now:", newState);
              return null;
            }
            return prev;
          });
        }
      };

      return state;
    } catch {
      // permissions.query not supported in some browsers (Firefox)
      console.log("[useMicrophoneCapture] permissions.query not supported — will check on request");
      return "unknown";
    }
  }, []);

  // ── Release mic stream ─────────────────────────────────
  const release = useCallback(() => {
    console.log("[useMicrophoneCapture] Releasing mic stream");

    // Stop all tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => {
        console.log("[useMicrophoneCapture] Stopping track:", t.label, t.readyState);
        t.stop();
      });
      streamRef.current = null;
      setStream(null);
    }

    // Disconnect analyser source
    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.disconnect(); } catch { /* already disconnected */ }
      sourceNodeRef.current = null;
    }

    // Close AudioContext (only the one we created for the analyser)
    if (audioCtxRef.current) {
      try { audioCtxRef.current.close(); } catch { /* already closed */ }
      audioCtxRef.current = null;
      setAudioContext(null);
    }

    setAnalyserNode(null);
    analyserRef.current = null;
    setIsActive(false);
    setTrackMuted(false);
  }, []);

  // ── Request microphone ─────────────────────────────────
  const requestMic = useCallback(async (constraints?: MediaTrackConstraints): Promise<MediaStream | null> => {
    // If already active, release first
    if (streamRef.current) {
      console.log("[useMicrophoneCapture] Releasing previous stream before new request");
      release();
    }

    setError(null);
    console.log("[useMicrophoneCapture] Requesting microphone with constraints:", JSON.stringify(constraints || "default"));

    try {
      const defaultConstraints: MediaTrackConstraints = {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        ...constraints,
      };

      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: defaultConstraints,
      });

      console.log("[useMicrophoneCapture] ✅ Mic stream acquired:", {
        tracks: micStream.getAudioTracks().length,
        trackLabels: micStream.getAudioTracks().map(t => t.label),
        trackStates: micStream.getAudioTracks().map(t => t.readyState),
        trackMuted: micStream.getAudioTracks().map(t => t.muted),
      });

      // Check for active tracks
      const activeTracks = micStream.getAudioTracks().filter(t => t.readyState === "live" && !t.muted);
      if (activeTracks.length === 0) {
        console.warn("[useMicrophoneCapture] Stream acquired but no active/unmuted tracks — possible device issue");
      }

      // Listen for track mute/unmute events
      micStream.getAudioTracks().forEach(track => {
        track.onmute = () => {
          console.warn("[useMicrophoneCapture] Track muted:", track.label);
          setTrackMuted(true);
        };
        track.onunmute = () => {
          console.log("[useMicrophoneCapture] Track unmuted:", track.label);
          setTrackMuted(false);
        };
        track.onended = () => {
          console.warn("[useMicrophoneCapture] Track ended:", track.label);
          // If this was our active stream, mark inactive
          if (streamRef.current === micStream) {
            setIsActive(false);
          }
        };
      });

      // Create AudioContext for analyser (tied to user gesture)
      let ctx: AudioContext;
      try {
        ctx = new AudioContext({ sampleRate: 16000 });
        // Resume if suspended (browser autoplay policy)
        if (ctx.state === "suspended") {
          console.log("[useMicrophoneCapture] AudioContext suspended, resuming...");
          await ctx.resume();
        }
        console.log("[useMicrophoneCapture] AudioContext state:", ctx.state);
      } catch (e) {
        console.error("[useMicrophoneCapture] Failed to create AudioContext:", e);
        // Stream still works for capture, just no VU meter
        streamRef.current = micStream;
        setStream(micStream);
        setPermission("granted");
        setIsActive(true);
        return micStream;
      }

      // Create AnalyserNode for VU meter
      let analyser: AnalyserNode | null = null;
      try {
        const source = ctx.createMediaStreamSource(micStream);
        analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.8;
        source.connect(analyser);
        // Do NOT connect analyser to destination — we only read
        sourceNodeRef.current = source;
        console.log("[useMicrophoneCapture] AnalyserNode created and connected");
      } catch (e) {
        console.warn("[useMicrophoneCapture] Failed to create analyser:", e instanceof Error ? e.message : String(e));
      }

      streamRef.current = micStream;
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;

      setStream(micStream);
      setAudioContext(ctx);
      setAnalyserNode(analyser);
      // getUserMedia succeeded → permission is definitively granted
      setPermission("granted");
      setIsActive(true);
      setTrackMuted(micStream.getAudioTracks().some(t => t.muted));

      // Refresh device list now that we have permission (labels are populated)
      refreshDevices();

      return micStream;
    } catch (err) {
      const micErr = classifyMicError(err);
      console.error("[useMicrophoneCapture] ❌ getUserMedia failed — error.name:", err instanceof DOMException ? err.name : (err instanceof Error ? err.name : "unknown"), "error.message:", err instanceof DOMException ? err.message : (err instanceof Error ? err.message : String(err)), "→ classified as:", micErr.type);

      // Update permission state ONLY for actual permission errors.
      // NotReadableError, NotFoundError, etc. are NOT permission denials.
      if (micErr.type === "NotAllowedError") {
        setPermission("denied");
      } else {
        // For non-permission errors, re-check the actual permission state
        // so we don't leave a stale "denied" from a previous failure.
        checkPermissionLive();
      }

      setError(micErr);
      setIsActive(false);
      return null;
    }
  }, [release, refreshDevices, checkPermissionLive]);

  // ── Retry ──────────────────────────────────────────────
  // Clears stale error, re-checks permission, then calls getUserMedia.
  // This is what the "Retry" button should call.
  const retry = useCallback(async (constraints?: MediaTrackConstraints): Promise<MediaStream | null> => {
    console.log("[useMicrophoneCapture] Retry — clearing stale state and re-checking permission");
    setError(null);

    // Re-check browser's actual permission state before attempting getUserMedia
    const currentPerm = await checkPermissionLive();
    console.log("[useMicrophoneCapture] Current permission on retry:", currentPerm);

    // If permission is "prompt" or "granted", try getUserMedia.
    // If "denied", don't attempt (browser will reject anyway) — but
    // the user can change it via browser settings and the onchange
    // listener will update our state, enabling the retry button.
    if (currentPerm === "denied") {
      setError({
        type: "NotAllowedError",
        message: "Microphone permission is still denied in browser settings.",
        recoveryHint: "Click the 🔒 lock icon in your browser address bar → Site settings → Microphone → Allow. The page will update automatically when you change the setting.",
      });
      return null;
    }

    return requestMic(constraints);
  }, [checkPermissionLive, requestMic]);

  // ── Clear error + re-check permission ──────────────────
  const clearError = useCallback(() => {
    setError(null);
    // Re-check the actual browser permission state when clearing error,
    // in case the user has fixed the issue since the error was set.
    checkPermissionLive();
  }, [checkPermissionLive]);

  // ── Initial permission check + device list + onchange ──
  useEffect(() => {
    checkPermissionLive();
    refreshDevices();

    // Listen for device changes (plug/unplug)
    const handler = () => refreshDevices();
    navigator.mediaDevices.addEventListener("devicechange", handler);
    return () => {
      navigator.mediaDevices.removeEventListener("devicechange", handler);
      // Clean up onchange listener
      if (permStatusRef.current) {
        permStatusRef.current.onchange = null;
      }
    };
  }, [checkPermissionLive, refreshDevices]);

  // ── Cleanup on unmount ─────────────────────────────────
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        console.log("[useMicrophoneCapture] Cleanup: stopping tracks on unmount");
        streamRef.current.getTracks().forEach(t => t.stop());
      }
      if (sourceNodeRef.current) {
        try { sourceNodeRef.current.disconnect(); } catch { /* ignore */ }
      }
      if (audioCtxRef.current) {
        try { audioCtxRef.current.close(); } catch { /* ignore */ }
      }
      if (permStatusRef.current) {
        permStatusRef.current.onchange = null;
      }
    };
  }, []);

  return {
    permission,
    stream,
    audioContext,
    analyserNode,
    devices,
    error,
    isActive,
    trackMuted,
    requestMic,
    release,
    refreshDevices,
    clearError,
    checkPermissionLive,
    retry,
  };
}
