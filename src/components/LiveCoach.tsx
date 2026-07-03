"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";

// ── Types ────────────────────────────────────────────────
interface TranscriptLine {
  id: string;
  speaker: string;
  text: string;
  isFinal: boolean;
  timestamp: number;
  isQuestion: boolean;
}

interface HintCard {
  id: string;
  question: string;
  answer: string;
  timestamp: number;
}

interface NoteCard {
  id: string;
  text: string;
  timestamp: number;
}

interface SessionStats {
  utterances: number;
  questionsDetected: number;
  hintsGenerated: number;
  notesGenerated: number;
  language: string;
  startedAt: number;
}

type AudioSource = "tab" | "mic" | "sys";
type ViewMode = "interviewer" | "candidate" | "both";
type ConnectionState = "offline" | "connecting" | "connected" | "listening" | "paused" | "error";

const WS_URL = "ws://localhost:3001";
const LANGUAGES: Record<string, string> = { en: "English", pt: "Português", es: "Español", fr: "Français" };
const HINT_LANGUAGE_MAP: Record<string, string> = { en: "en", pt: "pt-BR", es: "es", fr: "fr" };

// ── Question detection (local heuristic) ────────────────
const QUESTION_STARTERS = [
  "what", "how", "why", "when", "where", "who",
  "tell me", "walk me", "describe", "explain", "give me",
  "share", "can you", "could you", "would you", "do you",
  "have you", "are you", "what's", "how do", "what are",
  "tell us", "which", "name a", "provide",
];

function detectQuestion(text: string): boolean {
  const t = text.trim().toLowerCase();
  if (!t) return false;
  if (t.endsWith("?")) return true;
  if (QUESTION_STARTERS.some(s => t.startsWith(s)) && t.length > 12) return true;
  return false;
}

// ── Main Component ───────────────────────────────────────
export default function LiveCoach() {
  // Connection & session
  const [connState, setConnState] = useState<ConnectionState>("offline");
  const [isRecording, setIsRecording] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [showConsent, setShowConsent] = useState(false);

  // Settings
  const [audioSources, setAudioSources] = useState<Set<AudioSource>>(new Set(["tab"]));
  const [language, setLanguage] = useState("en");
  const [viewMode, setViewMode] = useState<ViewMode>("both");

  // Transcript
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const partialLines = useRef<Map<string, TranscriptLine>>(new Map());

  // Hints & Notes
  const [hints, setHints] = useState<HintCard[]>([]);
  const [notes, setNotes] = useState<NoteCard[]>([]);
  const [activeSidebarTab, setActiveSidebarTab] = useState<"hints" | "notes">("hints");

  // Stats
  const [stats, setStats] = useState<SessionStats>({
    utterances: 0, questionsDetected: 0, hintsGenerated: 0,
    notesGenerated: 0, language: "en", startedAt: 0,
  });

  // Session message (saved path or status)
  const [savedMsg, setSavedMsg] = useState("");

  // Refs
  const wsRef = useRef<WebSocket | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioStreamsRef = useRef<MediaStream[]>([]);
  const workletRef = useRef<AudioWorkletNode | ScriptProcessorNode | null>(null);
  const isRecordingRef = useRef(false);
  const viewModeRef = useRef(viewMode);
  const languageRef = useRef(language);
  const transcriptRef = useRef(transcript);
  // Track which Diarized speaker is the Interviewer (first to ask a question)
  const interviewerSpeakerRef = useRef<string | null>(null);
  const candidateSpeakerRef = useRef<string | null>(null);

  // Keep refs in sync
  useEffect(() => { viewModeRef.current = viewMode; }, [viewMode]);
  useEffect(() => { languageRef.current = language; }, [language]);
  useEffect(() => { transcriptRef.current = transcript; }, [transcript]);
  useEffect(() => { isRecordingRef.current = isRecording; }, [isRecording]);

  const toggleAudioSource = (s: AudioSource) => {
    setAudioSources(prev => {
      const next = new Set(prev);
      if (next.has(s)) {
        if (next.size > 1) next.delete(s); // Keep at least one
      } else {
        next.add(s);
      }
      return next;
    });
  };

  // Auto-scroll transcript
  useEffect(() => { transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [transcript]);

  // ── WebSocket ─────────────────────────────────────────
  const connectWs = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;
    setConnState("connecting");

    const ws = new WebSocket(WS_URL);
    ws.binaryType = "arraybuffer";

    ws.onopen = () => {
      setConnState("connected");
    };

    ws.onmessage = (e) => {
      if (e.data instanceof ArrayBuffer) return; // binary — shouldn't happen from server
      try {
        const msg = JSON.parse(e.data as string);
        handleServerMessage(msg);
      } catch {}
    };

    ws.onclose = () => {
      setConnState("offline");
      wsRef.current = null;
      if (isRecordingRef.current) {
        setIsRecording(false);
        stopAudioCapture();
      }
    };

    ws.onerror = () => {
      setConnState("error");
    };

    wsRef.current = ws;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendWs = useCallback((msg: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const sendAudio = useCallback((data: ArrayBuffer) => {
    if (wsRef.current?.readyState === WebSocket.OPEN && isRecordingRef.current) {
      wsRef.current.send(data);
    }
  }, []);

  function handleServerMessage(msg: Record<string, unknown>) {
    switch (msg.type) {
      case "status":
        if (msg.state === "listening") setConnState("listening");
        else if (msg.state === "paused") setConnState("paused");
        else if (msg.state === "stopped") {
          setConnState("connected");
          setIsRecording(false);
        }
        break;

      case "transcript": {
        const speaker = (msg.speaker as string) || "Speaker";
        const text = (msg.text as string) || "";
        const isFinal = msg.is_final as boolean;
        const isQ = detectQuestion(text);

        // Build speaker→role mapping: first speaker to ask a question is the interviewer
        if (isFinal && isQ && !interviewerSpeakerRef.current) {
          interviewerSpeakerRef.current = speaker;
          // The other diarized speaker is the candidate (if known)
          const allSpeakers = new Set(transcriptRef.current.filter(l => l.isFinal).map(l => l.speaker));
          allSpeakers.add(speaker);
          for (const s of allSpeakers) {
            if (s !== speaker) candidateSpeakerRef.current = s;
          }
        }

        const line: TranscriptLine = {
          id: `${Date.now()}-${speaker}`,
          speaker,
          text,
          isFinal,
          timestamp: Date.now(),
          isQuestion: isQ && isFinal,
        };

        if (!isFinal) {
          partialLines.current.set(speaker, line);
        } else {
          partialLines.current.delete(speaker);
          setStats(s => ({ ...s, utterances: s.utterances + 1 }));

          if (isQ) {
            setStats(s => ({ ...s, questionsDetected: s.questionsDetected + 1 }));
            if (viewModeRef.current === "candidate" || viewModeRef.current === "both") {
              generateHint(text);
            }
          }

          if ((viewModeRef.current === "interviewer" || viewModeRef.current === "both") && text.length > 20) {
            generateNote(text);
          }
        }

        setTranscript(prev => {
          const next = [...prev];
          const partialIdx = next.findIndex(l => l.speaker === speaker && !l.isFinal);
          if (partialIdx >= 0) next.splice(partialIdx, 1);
          next.push(line);
          return next.slice(-500);
        });
        break;
      }

      case "utterance_end":
        setStats(s => ({ ...s, utterances: s.utterances + 1 }));
        break;

      case "speech_started":
        break;

      case "session_ended":
        setConnState("connected");
        setIsRecording(false);
        if (msg.stats) {
          setStats(s => ({ ...s, ...(msg.stats as Partial<SessionStats>) }));
        }
        // Save session
        saveSession();
        break;

      case "error":
        console.error("[relay]", msg.message);
        break;

      case "pong":
        break;
    }
  }

  // ── Hint Generation (Claude API) ──────────────────────
  async function generateHint(question: string) {
    const id = `hint-${Date.now()}`;
    try {
      const res = await fetch("/api/interviews/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: `INTERVIEWER QUESTION: ${question}\n\nProvide a concise, technical answer (2-3 sentences). Be direct. No preamble.`,
          question: "live-coach-hint",
          category: "interview",
        }),
      });
      if (!res.ok) throw new Error("Hint API failed");
      const data = await res.json();
      const fb = data.feedback || {};
      // Extract the most useful text from the feedback object
      const answer = typeof fb === "string" ? fb
        : fb.detailedFeedback || fb.summary || (fb.strengths?.length ? fb.strengths.join("; ") : null)
        || JSON.stringify(fb).slice(0, 300) || "Hint unavailable.";

      setHints(prev => {
        const next = [{ id, question, answer, timestamp: Date.now() }, ...prev];
        return next.slice(0, 50);
      });
      setStats(s => ({ ...s, hintsGenerated: s.hintsGenerated + 1 }));
    } catch {
      // Fallback: show question without AI answer
      setHints(prev => {
        const next = [{ id, question, answer: "(AI hint unavailable — check API key)", timestamp: Date.now() }, ...prev];
        return next.slice(0, 50);
      });
    }
  }

  // ── Note Generation (Claude API) ──────────────────────
  async function generateNote(text: string) {
    const id = `note-${Date.now()}`;
    try {
      const res = await fetch("/api/interviews/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: `Candidate response: "${text}"\n\nExtract 2-3 key bullet points from this response. Use ✅ for strengths and ⚠️ for concerns.`,
          question: "live-coach-note",
          category: "behavioral",
        }),
      });
      if (!res.ok) throw new Error("Note API failed");
      const data = await res.json();
      const fb = data.feedback || {};
      const noteText = typeof fb === "string" ? fb
        : fb.detailedFeedback || [fb.strengths?.join("; "), fb.improvements?.join("; ")].filter(Boolean).join("\n") || "";

      if (noteText) {
        setNotes(prev => {
          const next = [{ id, text: noteText, timestamp: Date.now() }, ...prev];
          return next.slice(0, 50);
        });
        setStats(s => ({ ...s, notesGenerated: s.notesGenerated + 1 }));
      }
    } catch {
      // Notes are best-effort — fine to skip
    }
  }

  // ── Audio Capture ─────────────────────────────────────
  // ── Audio Capture ─────────────────────────────────────
  function stopAudioCapture() {
    if (workletRef.current) {
      try {
        if ("port" in workletRef.current && workletRef.current.port) {
          workletRef.current.port.onmessage = null;
        }
        workletRef.current.disconnect();
      } catch {}
      workletRef.current = null;
    }
    for (const stream of audioStreamsRef.current) {
      stream.getTracks().forEach(t => t.stop());
    }
    audioStreamsRef.current = [];
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }

  async function startAudioCapture() {
    const sources = audioSources;
    if (sources.has("sys") && sources.size === 1) {
      // Desktop system audio only — requires external capture tool
      setIsRecording(true);
      sendWs({ type: "start", language: HINT_LANGUAGE_MAP[language] || language, mode: viewMode });
      return;
    }

    audioCtxRef.current = new AudioContext({ sampleRate: 16000 });
    const ctx = audioCtxRef.current;
    const streams: MediaStream[] = [];

    // Capture Tab audio
    if (sources.has("tab")) {
      try {
        const ds = await navigator.mediaDevices.getDisplayMedia({
          audio: true,
          video: { width: 1, height: 1, frameRate: 1 } as MediaTrackConstraints,
        });
        const audioTrack = ds.getAudioTracks()[0];
        if (audioTrack) streams.push(new MediaStream([audioTrack]));
      } catch (e) {
        console.warn("Tab audio capture failed:", e);
      }
    }

    // Capture Mic audio
    if (sources.has("mic")) {
      try {
        const micStream = await navigator.mediaDevices.getUserMedia({
          audio: { sampleRate: 16000, channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true },
        });
        streams.push(micStream);
      } catch (e) {
        console.warn("Mic capture failed:", e);
      }
    }

    if (streams.length === 0) {
      alert("No audio sources could be captured. Check permissions.");
      setIsRecording(false);
      return;
    }

    // If we have both Tab and Mic, merge them through a single destination
    let combinedStream: MediaStream;
    if (streams.length === 1) {
      combinedStream = streams[0];
    } else {
      // Create a merger to combine Tab + Mic audio
      const merger = ctx.createChannelMerger(1);
      for (const s of streams) {
        const source = ctx.createMediaStreamSource(s);
        source.connect(merger);
      }
      const dest = ctx.createMediaStreamDestination();
      merger.connect(dest);
      combinedStream = dest.stream;
    }

    audioStreamsRef.current = streams;

    // Wire up audio → PCM → WebSocket via AudioWorklet
    try {
      const workletCode = `
        class AudioProcessor extends AudioWorkletProcessor {
          process(inputs) {
            const i = inputs[0];
            if (i && i[0] && i[0].length) {
              const f = i[0];
              const o = new Int16Array(f.length);
              for (let j = 0; j < f.length; j++) {
                const s = Math.max(-1, Math.min(1, f[j]));
                o[j] = s < 0 ? s * 0x8000 : s * 0x7FFF;
              }
              this.port.postMessage(o.buffer, [o.buffer]);
            }
            return true;
          }
        }
        registerProcessor('ap', AudioProcessor);
      `;
      const blob = new Blob([workletCode], { type: "application/javascript" });
      const url = URL.createObjectURL(blob);
      await ctx.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);

      const src = ctx.createMediaStreamSource(combinedStream);
      const node = new AudioWorkletNode(ctx, "ap");
      node.port.onmessage = (e: MessageEvent) => {
        if (isRecordingRef.current) sendAudio(e.data as ArrayBuffer);
      };
      src.connect(node);
      workletRef.current = node;
    } catch {
      console.warn("AudioWorklet unavailable, using ScriptProcessor fallback");
      const src = ctx.createMediaStreamSource(combinedStream);
      const processor = ctx.createScriptProcessor(2048, 1, 1);
      processor.onaudioprocess = (ev: AudioProcessingEvent) => {
        if (!isRecordingRef.current) return;
        const f = ev.inputBuffer.getChannelData(0);
        const o = new Int16Array(f.length);
        for (let i = 0; i < f.length; i++) {
          const s = Math.max(-1, Math.min(1, f[i]));
          o[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }
        sendAudio(o.buffer.slice(0));
      };
      src.connect(processor);
      processor.connect(ctx.destination);
      workletRef.current = processor;
    }

    setIsRecording(true);
    sendWs({ type: "start", language: HINT_LANGUAGE_MAP[language] || language, mode: viewMode });
  }

  // ── Session Persistence ───────────────────────────────
  function saveSession() {
    const sessionId = new Date().toISOString().replace(/[:.]/g, "-");
    const session = {
      id: sessionId,
      type: "live-coach",
      date: new Date().toISOString(),
      language: LANGUAGES[language] || language,
      viewMode,
      audioSource: [...audioSources].join("+"),
      stats: { ...stats, endedAt: Date.now() },
      transcript: transcriptRef.current.filter(l => l.isFinal).map(l => ({
        speaker: l.speaker,
        text: l.text,
        timestamp: l.timestamp,
        isQuestion: l.isQuestion,
      })),
      hints: hints.map(h => ({ question: h.question, answer: h.answer })),
      notes: notes.map(n => ({ text: n.text, timestamp: n.timestamp })),
    };

    try {
      const existing = localStorage.getItem("ib_live_coach_sessions");
      const sessions = existing ? JSON.parse(existing) : [];
      sessions.unshift(session);
      // Keep last 20 sessions
      localStorage.setItem("ib_live_coach_sessions", JSON.stringify(sessions.slice(0, 20)));
      setSavedMsg(`Session saved: ${sessionId}`);
      setTimeout(() => setSavedMsg(""), 5000);
    } catch {
      setSavedMsg("Session saved (in-memory only)");
    }
  }

  // ── Controls ──────────────────────────────────────────
  function handleStart() {
    if (!consentGiven) {
      setShowConsent(true);
      return;
    }
    connectWs();

    // Wait briefly for WebSocket to connect, then start audio
    const checkInterval = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        clearInterval(checkInterval);
        startAudioCapture();
      }
    }, 100);

    // Timeout after 5 seconds
    setTimeout(() => clearInterval(checkInterval), 5000);

    setStats({
      utterances: 0, questionsDetected: 0, hintsGenerated: 0,
      notesGenerated: 0, language, startedAt: Date.now(),
    });
    setTranscript([]);
    setHints([]);
    setNotes([]);
    setSavedMsg("");
    // Reset speaker role mapping for new session
    interviewerSpeakerRef.current = null;
    candidateSpeakerRef.current = null;
  }

  function handleStop() {
    setIsRecording(false);
    stopAudioCapture();
    sendWs({ type: "stop" });
  }

  function handleTest() {
    // Test button: verify relay connection, mic permissions, and hint pipeline
    connectWs();
    let testsPassed = 0;
    let testsFailed = 0;
    const results: string[] = [];

    const checkInterval = setInterval(async () => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        clearInterval(checkInterval);
        results.push("✅ Relay server connected");
        testsPassed++;

        // Test mic permission
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach(t => t.stop());
          results.push("✅ Microphone access granted");
          testsPassed++;
        } catch {
          results.push("⚠️ Microphone access denied");
          testsFailed++;
        }

        // Test tab audio
        try {
          const ds = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: { width: 1, height: 1, frameRate: 1 } as MediaTrackConstraints });
          ds.getTracks().forEach(t => t.stop());
          results.push("✅ Tab audio capture available");
          testsPassed++;
        } catch {
          results.push("⚠️ Tab audio capture not available (may need to share a tab)");
          testsFailed++;
        }

        // Test hint pipeline
        try {
          const res = await fetch("/api/interviews/feedback", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              transcript: "Test: Walk me through a DCF model",
              question: "test-hint",
              category: "technical",
            }),
          });
          if (res.ok) {
            results.push("✅ Hint/feedback API reachable");
            testsPassed++;
          } else {
            results.push("⚠️ Hint API returned " + res.status);
            testsFailed++;
          }
        } catch {
          results.push("⚠️ Hint API unreachable");
          testsFailed++;
        }

        results.push(testsPassed > 0
          ? `\n${testsPassed}/${testsPassed + testsFailed} tests passed — ready to start!`
          : "\nNo tests passed — check configuration.");

        // Show results as a note
        setNotes(prev => [{
          id: `test-${Date.now()}`,
          text: results.join("\n"),
          timestamp: Date.now(),
        }, ...prev]);
        setActiveSidebarTab("notes");
      }
    }, 200);

    setTimeout(() => {
      clearInterval(checkInterval);
      if (wsRef.current?.readyState !== WebSocket.OPEN) {
        setNotes(prev => [{
          id: `test-${Date.now()}`,
          text: "❌ Relay server unreachable at ws://localhost:3001\n\nMake sure to start the relay:\n  node ws-relay-server.mjs",
          timestamp: Date.now(),
        }, ...prev]);
        setActiveSidebarTab("notes");
      }
    }, 3000);
  }

  // ── View mode filtering display ───────────────────────
  const displayTranscript = transcript.filter(l => {
    if (!l.isFinal) return true; // Always show interim
    if (viewMode === "both") return true;
    const interviewerSpk = interviewerSpeakerRef.current;
    const candidateSpk = candidateSpeakerRef.current;
    // If we have identified speakers by role, use that
    if (interviewerSpk && candidateSpk) {
      if (viewMode === "interviewer") return l.speaker === candidateSpk; // Show only candidate
      if (viewMode === "candidate") return l.speaker === interviewerSpk; // Show only interviewer
    }
    // Fallback: use text-based question detection
    if (viewMode === "interviewer") return !l.isQuestion;
    if (viewMode === "candidate") return l.isQuestion;
    return true;
  });

  // ── Cleanup on unmount ────────────────────────────────
  useEffect(() => {
    return () => {
      stopAudioCapture();
      if (wsRef.current) {
        sendWs({ type: "stop" });
        wsRef.current.close();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── UI ────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full">
      {/* Consent Modal */}
      {showConsent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4 p-6 space-y-4">
            <h2 className="text-lg font-bold text-foreground">Before You Start Recording</h2>
            <div className="text-sm text-muted-foreground space-y-3">
              <p>
                This tool captures audio from your browser tab, microphone, or system output.
                If you are recording a conversation with another person (e.g., a live interview,
                meeting, or call), you may be <strong>legally required</strong> to obtain their
                consent first.
              </p>
              <p>
                In two-party consent jurisdictions (including California, Florida, and several
                other US states), recording a conversation without all parties&apos; knowledge
                and consent is unlawful.
              </p>
              <p className="text-red-600 font-medium">
                By proceeding, you confirm that you have the legal right to record this
                conversation and have obtained any necessary consent from all participants.
              </p>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => {
                  setConsentGiven(true);
                  setShowConsent(false);
                  // Proceed to start
                  setTimeout(() => handleStart(), 50);
                }}
                className="flex-1 bg-primary text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                I Confirm — Start Recording
              </button>
              <button
                onClick={() => setShowConsent(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium border border-border hover:bg-muted transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Top Control Bar ── */}
      <div className="flex items-center gap-2 px-3 py-2 bg-white border-b border-border flex-wrap flex-shrink-0">
        {/* Connection Status */}
        <div className="flex items-center gap-1.5 mr-1">
          <span className={cn(
            "inline-block w-2 h-2 rounded-full",
            connState === "listening" && "bg-red-500 animate-pulse",
            connState === "connected" && "bg-green-500",
            connState === "connecting" && "bg-amber-500 animate-pulse",
            connState === "paused" && "bg-amber-500",
            connState === "error" && "bg-red-500",
            connState === "offline" && "bg-gray-300",
          )} />
          <span className="text-[10px] text-muted-foreground font-medium">
            {connState === "listening" ? "Listening" :
             connState === "connected" ? "Connected" :
             connState === "connecting" ? "Connecting…" :
             connState === "paused" ? "Paused" :
             connState === "error" ? "Error" : "Offline"}
          </span>
        </div>

        <span className="text-muted-foreground/30">|</span>

        {/* Audio Source */}
        <span className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wide">Audio</span>
        <div className="flex bg-muted rounded-md overflow-hidden border border-border">
          {([
            { key: "tab" as AudioSource, label: "Tab", icon: "🖥" },
            { key: "mic" as AudioSource, label: "Mic", icon: "🎤" },
            { key: "sys" as AudioSource, label: "Sys", icon: "🔊" },
          ]).map(s => (
            <button
              key={s.key}
              disabled={isRecording}
              onClick={() => toggleAudioSource(s.key)}
              className={cn(
                "px-2 py-1 text-[10px] font-medium transition-colors border-r border-border last:border-r-0",
                audioSources.has(s.key) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent",
                isRecording && "opacity-50 cursor-not-allowed"
              )}
            >
              {s.icon} {s.label}
            </button>
          ))}
        </div>

        <span className="text-muted-foreground/30">|</span>

        {/* Language */}
        <span className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wide">Lang</span>
        <div className="flex bg-muted rounded-md overflow-hidden border border-border">
          {Object.entries({ en: "EN", pt: "PT", es: "ES", fr: "FR" }).map(([code, label]) => (
            <button
              key={code}
              onClick={() => {
                setLanguage(code);
                if (isRecording) sendWs({ type: "set_language", language: HINT_LANGUAGE_MAP[code] || code });
              }}
              className={cn(
                "px-2 py-1 text-[10px] font-medium transition-colors border-r border-border last:border-r-0",
                language === code ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <span className="text-muted-foreground/30">|</span>

        {/* View Mode */}
        <span className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wide">View</span>
        <div className="flex bg-muted rounded-md overflow-hidden border border-border">
          {([
            { key: "interviewer" as ViewMode, label: "Interviewer", icon: "🎯" },
            { key: "candidate" as ViewMode, label: "Candidate", icon: "💡" },
            { key: "both" as ViewMode, label: "Both", icon: "🔀" },
          ]).map(v => (
            <button
              key={v.key}
              onClick={() => setViewMode(v.key)}
              className={cn(
                "px-2 py-1 text-[10px] font-medium transition-colors border-r border-border last:border-r-0",
                viewMode === v.key ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent"
              )}
              title={v.key === "interviewer" ? "Notes on candidate responses" :
                     v.key === "candidate" ? "Answer hints from KB" : "Both notes and hints"}
            >
              {v.icon} {v.label}
            </button>
          ))}
        </div>

        <div className="flex-1" />

        {/* Controls */}
        <button
          onClick={handleTest}
          disabled={isRecording}
          className="px-2.5 py-1 text-[10px] font-medium rounded-md border border-border text-muted-foreground hover:bg-muted transition-colors disabled:opacity-40"
          title="Test relay connection, mic permissions, and hint pipeline"
        >
          🧪 Test
        </button>

        <button
          onClick={handleStart}
          disabled={isRecording || connState === "connecting"}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary text-white hover:opacity-90 transition-opacity disabled:opacity-40"
        >
          ▶ Start
        </button>

        <button
          onClick={handleStop}
          disabled={!isRecording}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-40"
        >
          ⏹ Stop
        </button>
      </div>

      {/* ── Main Content: Transcript + Sidebar ── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Transcript Panel */}
        <div className="flex-1 flex flex-col overflow-hidden border-r border-border">
          <div className="px-3 py-2 border-b border-border flex items-center justify-between flex-shrink-0">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
              📝 Live Transcript
            </span>
            <span className="text-[9px] text-muted-foreground">
              {LANGUAGES[language] || language}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-3 text-sm leading-relaxed">
            {displayTranscript.length === 0 && !isRecording && (
              <div className="text-center text-muted-foreground mt-20 text-sm">
                <p className="font-medium mb-1">Click <strong>Start</strong> to begin</p>
                <p className="text-xs">
                  Grant audio permissions when prompted. Transcripts appear here in real time.
                  {audioSources.has("sys") && (
                    <span className="block mt-2 text-amber-600">
                      Sys mode: run <code className="bg-muted px-1 rounded">node ws-relay-server.mjs</code> and use desktop capture tool.
                    </span>
                  )}
                </p>
              </div>
            )}
            {displayTranscript.length === 0 && isRecording && (
              <div className="text-center text-muted-foreground mt-20 text-sm animate-pulse">
                Listening… speak to see the transcript.
              </div>
            )}
            {displayTranscript.map(line => (
              <div
                key={line.id}
                className={cn(
                  "py-0.5 transition-opacity",
                  !line.isFinal && "text-muted-foreground/60",
                  line.isQuestion && line.isFinal && "border-l-[3px] border-amber-400 pl-2 bg-amber-50/50 my-0.5"
                )}
              >
                <span className="text-[10px] font-semibold text-primary mr-1.5">
                  {line.speaker}:
                </span>
                <span>{line.text}</span>
              </div>
            ))}
            <div ref={transcriptEndRef} />
          </div>
        </div>

        {/* Sidebar: Hints + Notes */}
        <div className="w-[380px] flex flex-col overflow-hidden bg-muted/20 flex-shrink-0">
          {/* Tabs */}
          <div className="flex border-b border-border flex-shrink-0">
            <button
              onClick={() => setActiveSidebarTab("hints")}
              className={cn(
                "flex-1 py-2 text-[11px] font-semibold text-center transition-colors border-b-2",
                activeSidebarTab === "hints"
                  ? "text-primary border-primary"
                  : "text-muted-foreground border-transparent hover:text-foreground"
              )}
            >
              💡 Hints <span className="text-[10px] opacity-60 ml-1">({hints.length})</span>
            </button>
            <button
              onClick={() => setActiveSidebarTab("notes")}
              className={cn(
                "flex-1 py-2 text-[11px] font-semibold text-center transition-colors border-b-2",
                activeSidebarTab === "notes"
                  ? "text-primary border-primary"
                  : "text-muted-foreground border-transparent hover:text-foreground"
              )}
            >
              📝 Notes <span className="text-[10px] opacity-60 ml-1">({notes.length})</span>
            </button>
          </div>

          {/* Hints Panel */}
          {activeSidebarTab === "hints" && (
            <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
              {hints.length === 0 && (
                <div className="text-center text-muted-foreground mt-16 text-xs">
                  💡 Answer hints appear here<br />when the interviewer asks a question.
                </div>
              )}
              {hints.map(hint => (
                <div key={hint.id} className="bg-white border border-border rounded-xl border-l-[3px] border-l-amber-400 p-3">
                  <div className="text-[9px] font-semibold text-amber-600 uppercase tracking-wide mb-1.5">Answer Hint</div>
                  <div className="text-xs font-medium text-foreground mb-2 pb-2 border-b border-border">
                    {hint.question}
                  </div>
                  <div className="text-xs leading-relaxed text-muted-foreground">
                    {hint.answer}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Notes Panel */}
          {activeSidebarTab === "notes" && (
            <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
              {notes.length === 0 && (
                <div className="text-center text-muted-foreground mt-16 text-xs">
                  📝 Notes appear here<br />as the candidate responds.
                </div>
              )}
              {savedMsg && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-xs text-green-700">
                  💾 {savedMsg}
                </div>
              )}
              {notes.map(note => (
                <div key={note.id} className="bg-white border border-border rounded-xl border-l-[3px] border-l-primary p-3">
                  <div className="text-[9px] font-semibold text-primary uppercase tracking-wide mb-1.5">Note</div>
                  <div className="text-xs leading-relaxed text-muted-foreground whitespace-pre-wrap">
                    {note.text}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom Stats Bar ── */}
      <div className="flex items-center gap-3 px-3 py-1.5 bg-white border-t border-border text-[10px] text-muted-foreground flex-shrink-0 flex-wrap">
        <span>Utts: <strong className="text-foreground">{stats.utterances}</strong></span>
        <span className="text-muted-foreground/30">|</span>
        <span>Questions: <strong className="text-foreground">{stats.questionsDetected}</strong></span>
        <span className="text-muted-foreground/30">|</span>
        <span>Hints: <strong className="text-foreground">{stats.hintsGenerated}</strong></span>
        <span className="text-muted-foreground/30">|</span>
        <span>Notes: <strong className="text-foreground">{stats.notesGenerated}</strong></span>
        <span className="text-muted-foreground/30">|</span>
        <span>Lang: <strong className="text-foreground">{LANGUAGES[language] || language}</strong></span>
        <span className="text-muted-foreground/30">|</span>
        <span>Mode: <strong className="text-foreground">{viewMode}</strong></span>
        {savedMsg && <span className="ml-auto text-green-600 font-medium">{savedMsg}</span>}
        <span className="ml-auto text-[8px] text-muted-foreground">Live Coach v1.0</span>
      </div>
    </div>
  );
}
