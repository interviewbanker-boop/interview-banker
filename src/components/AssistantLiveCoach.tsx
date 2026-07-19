"use client";

// ============================================================
// InterviewBanker — AI Interview Assistant Live Coach
// Dual-stream audio capture with deterministic speaker labeling,
// live AI coaching, per-question scoring, and Firestore-persisted
// session data.
//
// When the WebSocket relay server is available: uses Deepgram STT
// via dual-stream-audio for high-quality real-time transcription.
// When the relay is unavailable: falls back to browser-native
// SpeechRecognition API for microphone-only transcription.
// ============================================================

import { useState, useRef, useEffect, useCallback } from "react";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { incrementUsage, checkQuota, getEffectivePlan } from "@/lib/plans";
import { reformulateQuestion } from "@/lib/knowledgeBase";
import { classifyUtterance } from "@/lib/questionDetection";
import { cn } from "@/lib/utils";
import AudioLevelMeter from "@/components/AudioLevelMeter";
import { useMicrophoneCapture, classifyMicError } from "@/hooks/useMicrophoneCapture";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import type { MicCaptureError } from "@/hooks/useMicrophoneCapture";
import { checkRelayHealth, clearRelayCache, isSpeechRecognitionSupported } from "@/lib/relay-health";
import type { RelayHealthResult } from "@/lib/relay-health";
import {
  captureDualStreams,
  stopDualStreams,
  type DualStreamConfig,
  type DualStreamState,
  type StreamLabel,
} from "@/lib/dual-stream-audio";

// ── Types ────────────────────────────────────────────────

interface TranscriptLine {
  id: string;
  speaker: string;
  text: string;
  isFinal: boolean;
  timestamp: number;
  isQuestion: boolean;
  sequenceIndex: number;
}

interface HintCard {
  id: string;
  question: string;
  answer: string;
  timestamp: number;
}

interface QaPairState {
  questionText: string;
  modelAnswerText: string;
  candidateAnswerText: string | null;
  score: number | null;
  scoreRationale: string | null;
  qaId: string | null;
}

interface SessionSummaryData {
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  improvementSuggestions: string[];
  generatedAt: number;
  retryCount: number;
}

type ConnectionState = "offline" | "connecting" | "connected" | "listening" | "error";
type SummaryStatus = "idle" | "generating" | "completed" | "failed";
type AudioMode = "relay" | "browser";

// Question detection lives in @/lib/questionDetection (unit-tested, reused).

// ── Main Component ───────────────────────────────────────

interface AssistantLiveCoachProps {
  company?: string;
  stage?: string;
  onBack?: () => void;
}

export default function AssistantLiveCoach({ company, stage }: AssistantLiveCoachProps) {
  const { getIdToken } = useFirebaseAuth();

  // Shared mic capture hook (for mic-only mode — dual-stream mode uses captureDualStreams)
  const micCapture = useMicrophoneCapture();

  // Browser-native speech recognition (fallback when relay is unavailable)
  const speechRec = useSpeechRecognition();

  // Audio mode: relay (Deepgram via dual-stream-audio) or browser (SpeechRecognition)
  const [audioMode, setAudioMode] = useState<AudioMode | null>(null);
  const [relayHealth, setRelayHealth] = useState<RelayHealthResult | null>(null);

  // Session state
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [consentGiven, setConsentGiven] = useState(false);
  const [streamConfig, setStreamConfig] = useState<DualStreamConfig>({ tabAudio: true, microphone: false });

  // Connection state (one per stream + overall)
  const [tabConnState, setTabConnState] = useState<ConnectionState>("offline");
  const [micConnState, setMicConnState] = useState<ConnectionState>("offline");
  const [isRecording, setIsRecording] = useState(false);

  // VU meter analyser nodes (from dual-stream capture or direct mic)
  const [tabAnalyser, setTabAnalyser] = useState<AnalyserNode | null>(null);
  const [micAnalyser, setMicAnalyser] = useState<AnalyserNode | null>(null);

  // Mic capture error display
  const [micError, setMicError] = useState<MicCaptureError | null>(null);

  // No-signal detection
  const [noSignalWarning, setNoSignalWarning] = useState<Set<StreamLabel>>(new Set());
  const noSignalCheckRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Session data
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [hints, setHints] = useState<HintCard[]>([]);
  const [qaPairs, setQaPairs] = useState<QaPairState[]>([]);
  const [stats, setStats] = useState({ utterances: 0, questions: 0, hints: 0, startedAt: 0 });

  // Summary
  const [summary, setSummary] = useState<SessionSummaryData | null>(null);
  const [summaryStatus, setSummaryStatus] = useState<SummaryStatus>("idle");
  const [showSummary, setShowSummary] = useState(false);

  // Stream drop warnings
  const [droppedStreams, setDroppedStreams] = useState<Set<StreamLabel>>(new Set());

  // Refs for async access
  const dualStreamRef = useRef<DualStreamState | null>(null);
  const isRecordingRef = useRef(false);
  const partialLines = useRef<Map<string, TranscriptLine>>(new Map());
  const questionsRef = useRef<string[]>([]);
  const transcriptRef = useRef<TranscriptLine[]>([]);
  const qaPairsRef = useRef<QaPairState[]>([]);
  const sequenceIndexRef = useRef(0);
  const sessionIdRef = useRef<string | null>(null);
  const lastHintQuestion = useRef("");
  const previousQuestionRef = useRef("");
  const audioModeRef = useRef<AudioMode | null>(null);

  // Browser-mode mic refs
  const browserStreamRef = useRef<MediaStream | null>(null);
  const browserAudioCtxRef = useRef<AudioContext | null>(null);
  const browserAnalyserSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  // Incremental persistence queue
  const persistQueue = useRef<TranscriptLine[]>([]);
  const persistTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Candidate answer tracking
  const currentQuestionRef = useRef<string | null>(null);
  const candidateAnswerBuffer = useRef<string[]>([]);
  const answerTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track last processed browser speech to detect new utterances
  const lastBrowserTranscriptRef = useRef("");

  // Sync refs
  useEffect(() => { isRecordingRef.current = isRecording; }, [isRecording]);
  useEffect(() => { transcriptRef.current = transcript; }, [transcript]);
  useEffect(() => { sessionIdRef.current = sessionId; }, [sessionId]);
  useEffect(() => { audioModeRef.current = audioMode; }, [audioMode]);

  // ── Check relay health on mount ──────────────────────────
  useEffect(() => {
    checkRelayHealth().then(result => {
      setRelayHealth(result);
      const mode = result.available ? "relay" : "browser";
      setAudioMode(mode);
      console.log("[assistant-coach] Relay health:", result.available ? "AVAILABLE" : "UNAVAILABLE", "→ mode:", mode);

      // In browser mode, tab audio isn't available — default to mic only
      if (!result.available) {
        setStreamConfig({ tabAudio: false, microphone: true });
      }
    });
  }, []);


  // ── No-Signal Detection ───────────────────────────────
  useEffect(() => {
    if (!isRecording) {
      setNoSignalWarning(new Set());
      if (noSignalCheckRef.current) {
        clearInterval(noSignalCheckRef.current);
        noSignalCheckRef.current = null;
      }
      return;
    }

    const silentSince = { Interviewer: Date.now(), Candidate: Date.now() };

    noSignalCheckRef.current = setInterval(() => {
      const warnings = new Set<StreamLabel>();

      const checkAnalyser = (analyser: AnalyserNode | null, label: StreamLabel) => {
        if (!analyser) return;
        const data = new Float32Array(analyser.frequencyBinCount);
        analyser.getFloatTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
        const rms = Math.sqrt(sum / data.length);

        if (rms < 0.003) {
          if (Date.now() - silentSince[label] > 6000) {
            warnings.add(label);
          }
        } else {
          silentSince[label] = Date.now();
        }
      };

      if (streamConfig.tabAudio) checkAnalyser(tabAnalyser, "Interviewer");
      if (streamConfig.microphone) checkAnalyser(micAnalyser, "Candidate");

      setNoSignalWarning(warnings);
    }, 3000);

    return () => {
      if (noSignalCheckRef.current) clearInterval(noSignalCheckRef.current);
    };
  }, [isRecording, tabAnalyser, micAnalyser, streamConfig.tabAudio, streamConfig.microphone]);

  // ── Incremental Transcript Persistence ────────────────

  const flushTranscript = useCallback(async (drainAll: boolean = false) => {
    if (persistQueue.current.length === 0) return;
    const batchSize = 10;
    const lines = persistQueue.current.splice(0, drainAll ? persistQueue.current.length : batchSize);
    const sid = sessionIdRef.current;
    if (!sid) return;

    try {
      const token = await getIdToken().catch(() => null);
      const res = await fetch(`/api/assistant-sessions/${sid}/transcript`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ lines }),
      });
      if (!res.ok) {
        console.warn("[assistant-coach] Transcript flush failed:", res.status);
        persistQueue.current.unshift(...lines);
      } else if (drainAll && persistQueue.current.length > 0) {
        await flushTranscript(true);
      }
    } catch (e) {
      console.warn("[assistant-coach] Transcript flush error:", e instanceof Error ? e.message : String(e));
      persistQueue.current.unshift(...lines);
    }
  }, [getIdToken]);

  // Start persistence timer on recording
  useEffect(() => {
    if (isRecording) {
      persistTimerRef.current = setInterval(() => flushTranscript(false), 5000);
    } else if (persistTimerRef.current) {
      clearInterval(persistTimerRef.current);
      persistTimerRef.current = null;
      flushTranscript(true);
    }
    return () => {
      if (persistTimerRef.current) clearInterval(persistTimerRef.current);
    };
  }, [isRecording, flushTranscript]);

  // ── Transcript Handler ────────────────────────────────

  const handleTranscript = useCallback((label: StreamLabel, text: string, isFinal: boolean) => {
    const verdict = classifyUtterance(text);
    const isQ = verdict.isQuestion && isFinal;
    const idx = sequenceIndexRef.current++;
    const line: TranscriptLine = {
      id: `${Date.now()}-${label}-${idx}`,
      speaker: label,
      text,
      isFinal,
      timestamp: Date.now(),
      isQuestion: isQ,
      sequenceIndex: idx,
    };

    if (isFinal) {
      partialLines.current.delete(label);
      setStats(s => ({ ...s, utterances: s.utterances + 1, questions: s.questions + (isQ ? 1 : 0) }));
      console.log(`[assistant-coach] Final: ${label} | Q:${isQ} (${verdict.reason}) | "${text.slice(0, 80)}"`);

      // Queue for Firestore persistence
      persistQueue.current.push(line);

      // Handle interviewer questions
      if (label === "Interviewer" && isQ) {
        questionsRef.current.push(text);
        currentQuestionRef.current = text;
        console.log("[assistant-coach] → Detected question, generating hint...");
        generateHint(text);

        // If there's a pending candidate answer, score it before moving to next question
        if (candidateAnswerBuffer.current.length > 0 && currentQuestionRef.current) {
          scoreCurrentAnswer();
        }
      }

      // Track candidate answers
      if (label === "Candidate") {
        candidateAnswerBuffer.current.push(text);
        // Reset answer timeout — if 10s of silence, consider the answer complete
        if (answerTimeoutRef.current) clearTimeout(answerTimeoutRef.current);
        answerTimeoutRef.current = setTimeout(() => {
          if (candidateAnswerBuffer.current.length > 0 && currentQuestionRef.current) {
            scoreCurrentAnswer();
          }
        }, 10000);
      }
    } else {
      partialLines.current.set(label, line);
    }

    setTranscript(prev => {
      const next = prev.filter(l => !(!l.isFinal && l.speaker === label));
      next.push(line);
      return next.slice(-500);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Handle browser SpeechRecognition results ─────────────
  useEffect(() => {
    if (audioMode !== "browser" || !isRecording) return;
    if (!speechRec.transcript || speechRec.transcript.length < 3) return;
    if (speechRec.transcript === lastBrowserTranscriptRef.current) return;

    // New speech detected from browser STT — treat as "Candidate" transcript
    const newSpeech = speechRec.transcript;
    lastBrowserTranscriptRef.current = newSpeech;

    // Get just the new part (the transcript accumulates)
    // We process the full transcript as one final utterance
    handleTranscript("Candidate", newSpeech, true);
  }, [audioMode, isRecording, speechRec.transcript, handleTranscript]);

  // ── Status Handler ────────────────────────────────────

  const handleStatusChange = useCallback((label: StreamLabel, state: string) => {
    const connState = state as ConnectionState;
    if (label === "Interviewer") setTabConnState(connState);
    else setMicConnState(connState);
  }, []);

  // ── Stream Drop Handler ──────────────────────────────

  const handleStreamDrop = useCallback((label: StreamLabel) => {
    setDroppedStreams(prev => new Set(prev).add(label));
    console.warn(`[assistant-coach] Stream dropped: ${label}`);
  }, []);

  // ── Hint Generation ──────────────────────────────────

  async function generateHint(question: string) {
    if (question === lastHintQuestion.current) return;
    previousQuestionRef.current = lastHintQuestion.current;
    lastHintQuestion.current = question;

    const id = `hint-${Date.now()}`;
    const cleanQ = reformulateQuestion(question);
    const hintStartTime = Date.now();

    // ── Shared 3-tier RAG layer ──
    // Tier 1 quiz-bank match → pre-written answer; Tier 2 vault-grounded;
    // Tier 3 ungrounded DeepSeek. The server does the tiering + logs the
    // score/tier; this replaces the old client-side matcher + feedback call.
    try {
      const token = await getIdToken().catch(() => null);
      const res = await fetch("/api/rag/answer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ question }),
      });
      if (!res.ok) throw new Error("RAG API status " + res.status);
      const data = await res.json();
      const answer: string = data.answer || "Hint unavailable.";
      const elapsed = Date.now() - hintStartTime;
      console.log(`[assistant-coach] ✅ hint tier=${data.tier} scores=${JSON.stringify(data.scores ?? {})} elapsedMs:${elapsed} q="${cleanQ.slice(0, 60)}"`);
      setHints(prev => [{ id, question: cleanQ, answer, timestamp: Date.now() }, ...prev].slice(0, 50));
      setStats(s => ({ ...s, hints: s.hints + 1 }));
      persistQaPair(cleanQ, answer);
    } catch (e) {
      const elapsed = Date.now() - hintStartTime;
      console.warn("[assistant-coach] ❌ Hint failed:", e instanceof Error ? e.message : String(e), "elapsedMs:", elapsed);
      setHints(prev => [{ id, question: cleanQ, answer: "(Hint unavailable)", timestamp: Date.now() }, ...prev].slice(0, 50));
    }
  }

  // ── QA Pair Persistence ──────────────────────────────

  async function persistQaPair(questionText: string, modelAnswerText: string) {
    const sid = sessionIdRef.current;
    if (!sid) return;

    try {
      const token = await getIdToken().catch(() => null);
      const res = await fetch(`/api/assistant-sessions/${sid}/qa-pair`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ questionText, modelAnswerText }),
      });
      if (res.ok) {
        const data = await res.json();
        const qaPair: QaPairState = {
          questionText,
          modelAnswerText,
          candidateAnswerText: null,
          score: null,
          scoreRationale: null,
          qaId: data.qaId,
        };
        setQaPairs(prev => [...prev, qaPair]);
        qaPairsRef.current = [...qaPairsRef.current, qaPair];
      }
    } catch (e) {
      console.warn("[assistant-coach] QA pair persist failed:", e instanceof Error ? e.message : String(e));
    }
  }

  // ── Score Current Answer ─────────────────────────────

  async function scoreCurrentAnswer() {
    const question = currentQuestionRef.current;
    const answer = candidateAnswerBuffer.current.join(" ");
    if (!question || !answer || answer.trim().length < 10) {
      candidateAnswerBuffer.current = [];
      return;
    }

    candidateAnswerBuffer.current = [];
    currentQuestionRef.current = null;
    if (answerTimeoutRef.current) clearTimeout(answerTimeoutRef.current);

    const sid = sessionIdRef.current;
    if (!sid) return;

    const scoreStartTime = Date.now();

    try {
      const token = await getIdToken().catch(() => null);
      const res = await fetch(`/api/assistant-sessions/${sid}/score`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ questionText: question, candidateAnswerText: answer }),
      });

      if (res.ok) {
        const data = await res.json();
        const elapsed = Date.now() - scoreStartTime;
        setQaPairs(prev => {
          const updated = [...prev];
          // Replace findLastIndex with reverse loop for broader browser compat
          let unscored = -1;
          for (let i = updated.length - 1; i >= 0; i--) {
            if (updated[i].questionText === question && updated[i].score === null) {
              unscored = i;
              break;
            }
          }
          if (unscored >= 0) {
            updated[unscored] = {
              ...updated[unscored],
              candidateAnswerText: answer,
              score: data.score,
              scoreRationale: data.rationale,
            };
          }
          qaPairsRef.current = updated;
          return updated;
        });
        console.log("[assistant-coach] ✅ Answer scored:", data.score, "/100", "model:", data.modelUsed || "unknown", "elapsedMs:", elapsed);
      } else {
        const elapsed = Date.now() - scoreStartTime;
        console.warn("[assistant-coach] ❌ Scoring API error:", res.status, "elapsedMs:", elapsed);
      }
    } catch (e) {
      const elapsed = Date.now() - scoreStartTime;
      console.warn("[assistant-coach] ❌ Scoring failed:", e instanceof Error ? e.message : String(e), "elapsedMs:", elapsed);
    }
  }

  // ── Start Session ────────────────────────────────────

  async function handleStart() {
    // Enforce quota — single monthly AI Assistant voice-minute allowance
    const tier = getEffectivePlan();
    const qc = checkQuota("voiceAgentMinutes", tier);
    if (!qc.allowed) {
      alert(`Voice minute limit reached (${qc.used}/${qc.limit} min this month). Upgrade to continue.`);
      return;
    }

    // Reset state
    setStats({ utterances: 0, questions: 0, hints: 0, startedAt: Date.now() });
    setTranscript([]); setHints([]); setQaPairs([]);
    setSummary(null); setSummaryStatus("idle"); setShowSummary(false);
    setDroppedStreams(new Set());
    setTabAnalyser(null); setMicAnalyser(null);
    setMicError(null);
    questionsRef.current = [];
    sequenceIndexRef.current = 0;
    candidateAnswerBuffer.current = [];
    currentQuestionRef.current = null;
    lastHintQuestion.current = "";
    persistQueue.current = [];
    lastBrowserTranscriptRef.current = "";

    // Create session in Firestore
    let newSessionId: string;

    // ── Pre-acquire display stream IMMEDIATELY while user gesture is fresh ──
    // getDisplayMedia() MUST be called synchronously from the click handler.
    // If we await fetch() first, the user gesture expires → NotAllowedError.
    let preAcquiredDisplayStream: MediaStream | null = null;
    if (streamConfig.tabAudio) {
      try {
        preAcquiredDisplayStream = await navigator.mediaDevices.getDisplayMedia({
          audio: true,
          video: { width: 1, height: 1, frameRate: 1 } as MediaTrackConstraints,
        });
        preAcquiredDisplayStream.getVideoTracks().forEach((t) => t.stop());
        console.log("[assistant-coach] Display stream pre-acquired, audio tracks:", preAcquiredDisplayStream.getAudioTracks().length);
      } catch (err) {
        const errName = err instanceof DOMException ? err.name : "unknown";
        console.error("[assistant-coach] getDisplayMedia failed:", errName);
        if (errName === "NotAllowedError") {
          setMicError({
            type: "NotAllowedError",
            message: "Screen/tab sharing was denied or cancelled.",
            recoveryHint: "When the share dialog appears, select a tab and check 'Share tab audio'. On Windows, verify Settings → Privacy → Screen recording is enabled.",
          });
        } else {
          setMicError(classifyMicError(err));
        }
        return;
      }
    }
    try {
      const token = await getIdToken().catch(() => null);
      const res = await fetch("/api/assistant-sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          company: company || "",
          stage: stage || "",
          streamsUsed: streamConfig.tabAudio && streamConfig.microphone ? "both" : streamConfig.tabAudio ? "tab" : "mic",
        }),
      });
      if (!res.ok) throw new Error("Session creation failed: " + res.status);
      const data = await res.json();
      newSessionId = data.sessionId;
      setSessionId(newSessionId);
      sessionIdRef.current = newSessionId;
      console.log("[assistant-coach] Session created:", newSessionId);
    } catch (e) {
      alert("Failed to create session. Please try again.");
      console.error("[assistant-coach] Session creation error:", e);
      return;
    }

    // ── Choose audio pipeline based on mode ─────────────
    if (audioModeRef.current === "relay") {
      await startRelayCapture(newSessionId, preAcquiredDisplayStream);
    } else {
      await startBrowserCapture(newSessionId, preAcquiredDisplayStream);
    }
  }

  // ── RELAY mode: dual-stream capture via Deepgram ──────
  async function startRelayCapture(_sessionId: string, preAcquiredDisplayStream: MediaStream | null) {
    try {
      const state = await captureDualStreams(
        streamConfig,
        handleTranscript,
        handleStatusChange,
        handleStreamDrop,
        preAcquiredDisplayStream,
      );
      dualStreamRef.current = state;
      setIsRecording(true);

      // Store analyser nodes for VU meters
      setTabAnalyser(state.tabAnalyser);
      setMicAnalyser(state.micAnalyser);

      if (state.audioContext) {
        console.log("[assistant-coach] AudioContext state:", state.audioContext.state);
      }

      // Check for partial failures
      if (state.micCaptureError && streamConfig.microphone) {
        const micErr = classifyMicError(state.micCaptureError);
        console.warn("[assistant-coach] ⚠️ Mic capture failed (partial success):", micErr.type, micErr.message);
        setMicError(micErr);
      }
      if (state.tabCaptureError && streamConfig.tabAudio) {
        const tabErr = classifyMicError(state.tabCaptureError);
        console.warn("[assistant-coach] ⚠️ Tab audio capture failed (partial success):", tabErr.type, tabErr.message);
        if (!state.micStream) {
          setMicError(tabErr);
        }
      }

      console.log("[assistant-coach] Recording started (relay mode)");
    } catch (e) {
      const errMsg = e instanceof Error ? e.message : "Failed to start audio capture";
      console.error("[assistant-coach] Audio capture error:", errMsg, "name:", (e as Error).name);

      // The error from captureDualStreams wraps the original cause in the message.
      // Check the message string for the real error name before classifyMicError,
      // which only recognizes DOMException names (not "NoAudioSourceError").
      const isTabDenied = errMsg.includes("Tab error: NotAllowedError");
      const isMicDenied = errMsg.includes("Mic error: NotAllowedError");
      const isTabAborted = errMsg.includes("Tab error: AbortError");
      const isMicAborted = errMsg.includes("Mic error: AbortError");

      if (isTabDenied || isTabAborted) {
        setMicError({
          type: "NotAllowedError",
          message: "Screen/tab sharing was denied or cancelled.",
          recoveryHint: "When the share dialog appears, select a tab and check 'Share tab audio'. On Windows, check Settings → Privacy & security → Screen recording is enabled. If using only microphone, uncheck Tab Audio.",
        });
      } else if (isMicDenied || isMicAborted) {
        setMicError({
          type: "NotAllowedError",
          message: "Microphone permission was denied.",
          recoveryHint: "Allow microphone access in your browser settings (click the lock icon → Microphone → Allow). If using only tab audio, uncheck Microphone.",
        });
      } else {
        const micErr = classifyMicError(e);
        console.error("[assistant-coach] Classified as:", micErr.type, micErr.message);
        setMicError(micErr);
      }
    }
  }

  // ── BROWSER mode: native SpeechRecognition + getUserMedia ──
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async function startBrowserCapture(_sessionId: string, preAcquiredDisplayStream: MediaStream | null) {
    if (!streamConfig.microphone && !streamConfig.tabAudio) {
      setMicError({
        type: "NotAllowedError",
        message: "At least one audio source must be enabled.",
        recoveryHint: "Enable microphone or tab audio to start recording.",
      });
      return;
    }

    try {
      // ── Mic capture ────────────────────────────────
      if (streamConfig.microphone) {
        const micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        browserStreamRef.current = micStream;

        console.log("[assistant-coach] ✅ Browser-mode mic acquired:", {
          tracks: micStream.getAudioTracks().length,
          labels: micStream.getAudioTracks().map(t => t.label),
        });

        // Create AudioContext for VU meter
        const ctx = new AudioContext({ sampleRate: 16000 });
        browserAudioCtxRef.current = ctx;

        if (ctx.state === "suspended") {
          await ctx.resume();
        }

        const source = ctx.createMediaStreamSource(micStream);
        browserAnalyserSourceRef.current = source;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.8;
        source.connect(analyser);
        // Do NOT connect to destination — we only read for VU meter
        setMicAnalyser(analyser);

        // Start browser speech recognition
        speechRec.reset();
        speechRec.startListening();
        setMicConnState("listening");
      }

      // ── Tab audio capture ──────────────────────────
      // NOTE: In browser mode, we can capture tab audio but we can't
      // transcribe it without the relay server. We can still capture
      // it for VU meter display.
      if (streamConfig.tabAudio) {
        try {
          const displayStream = await navigator.mediaDevices.getDisplayMedia({
            audio: true,
            video: { width: 1, height: 1, frameRate: 1 } as MediaTrackConstraints,
          });
          displayStream.getVideoTracks().forEach(t => t.stop());

          const audioTracks = displayStream.getAudioTracks();
          if (audioTracks.length > 0) {
            const tabStream = new MediaStream(audioTracks);

            // We can show a VU meter for tab audio even without transcription
            if (browserAudioCtxRef.current) {
              const tabSource = browserAudioCtxRef.current.createMediaStreamSource(tabStream);
              const tabAnal = browserAudioCtxRef.current.createAnalyser();
              tabAnal.fftSize = 256;
              tabAnal.smoothingTimeConstant = 0.8;
              tabSource.connect(tabAnal);
              setTabAnalyser(tabAnal);
            }

            setTabConnState("listening");
            console.log("[assistant-coach] ⚠️ Tab audio captured but transcription unavailable in browser mode — VU meter only");
          } else {
            setTabConnState("offline");
            console.warn("[assistant-coach] Tab shared but NO audio track — check 'Share tab audio' checkbox");
          }
        } catch (err) {
          console.warn("[assistant-coach] Tab audio capture failed:", err instanceof DOMException ? err.name : "unknown");
          setTabConnState("offline");
        }
      }

      setIsRecording(true);
      console.log("[assistant-coach] Recording started (browser mode)");
    } catch (e) {
      const micErr = classifyMicError(e);
      console.error("[assistant-coach] Browser-mode capture error:", micErr.type, micErr.message);
      setMicError(micErr);

      // Clean up any partial resources
      if (browserStreamRef.current) {
        browserStreamRef.current.getTracks().forEach(t => t.stop());
        browserStreamRef.current = null;
      }
      if (browserAudioCtxRef.current) {
        browserAudioCtxRef.current.close().catch(() => {});
        browserAudioCtxRef.current = null;
      }
    }
  }

  // ── Stop Session ─────────────────────────────────────

  async function handleStop() {
    setIsRecording(false);

    // Score any pending answer
    if (candidateAnswerBuffer.current.length > 0 && currentQuestionRef.current) {
      await scoreCurrentAnswer();
    }
    if (answerTimeoutRef.current) clearTimeout(answerTimeoutRef.current);

    // Stop browser speech recognition
    speechRec.stopListening();

    // Stop audio streams (relay mode)
    if (dualStreamRef.current) {
      stopDualStreams(dualStreamRef.current);
      dualStreamRef.current = null;
    }

    // Stop audio streams (browser mode)
    if (browserStreamRef.current) {
      browserStreamRef.current.getTracks().forEach(t => t.stop());
      browserStreamRef.current = null;
    }
    if (browserAnalyserSourceRef.current) {
      try { browserAnalyserSourceRef.current.disconnect(); } catch { /* ignore */ }
      browserAnalyserSourceRef.current = null;
    }
    if (browserAudioCtxRef.current) {
      browserAudioCtxRef.current.close().catch(() => {});
      browserAudioCtxRef.current = null;
    }

    // Clear VU meter nodes
    setTabAnalyser(null);
    setMicAnalyser(null);

    const duration = Math.round((Date.now() - stats.startedAt) / 1000);
    const minutesUsed = Math.max(1, Math.round(duration / 60));
    try { incrementUsage("voiceAgentMinutes", minutesUsed); } catch {}

    // Final transcript flush — drain ALL queued lines
    await flushTranscript(true);

    // Update session with endedAt
    const sid = sessionIdRef.current;
    if (sid) {
      try {
        const token = await getIdToken().catch(() => null);
        await fetch(`/api/assistant-sessions/${sid}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ endedAt: Date.now() }),
        });
      } catch {
        // Non-critical
      }
    }

    // Generate summary
    await generateSessionSummary();
  }

  // ── Generate / Retry Summary ─────────────────────────

  async function generateSessionSummary() {
    const sid = sessionIdRef.current;
    if (!sid) return;

    setSummaryStatus("generating");
    console.log("[assistant-coach] Generating summary for session:", sid);

    try {
      const token = await getIdToken().catch(() => null);
      const res = await fetch(`/api/assistant-sessions/${sid}/summary`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (res.ok) {
        const data = await res.json();
        setSummary(data.summary);
        setSummaryStatus("completed");
        setShowSummary(true);
        console.log("[assistant-coach] ✅ Summary generated, score:", data.summary.overallScore);
      } else {
        const errData = await res.json().catch(() => ({}));
        console.error("[assistant-coach] ❌ Summary failed:", res.status, errData.detail || errData.error);
        setSummaryStatus("failed");
        setShowSummary(true);
      }
    } catch (e) {
      console.error("[assistant-coach] ❌ Summary error:", e instanceof Error ? e.message : String(e));
      setSummaryStatus("failed");
      setShowSummary(true);
    }
  }

  async function retrySummary() {
    await generateSessionSummary();
  }

  // ── Cleanup on unmount + beforeunload ────────────────────

  useEffect(() => {
    const cleanup = () => {
      if (dualStreamRef.current) {
        stopDualStreams(dualStreamRef.current);
      }
      if (browserStreamRef.current) {
        browserStreamRef.current.getTracks().forEach(t => t.stop());
      }
      if (browserAudioCtxRef.current) {
        browserAudioCtxRef.current.close().catch(() => {});
      }
      speechRec.stopListening();
      if (answerTimeoutRef.current) clearTimeout(answerTimeoutRef.current);
      if (persistTimerRef.current) clearInterval(persistTimerRef.current);
    };

    const handleBeforeUnload = () => {
      console.log("[assistant-coach] beforeunload — stopping streams");
      cleanup();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      cleanup();
    };
  }, []); // Empty deps — cleanup only on actual unmount.
  // Using [speechRec] (which returns a NEW object every render from
  // useSpeechRecognition) causes cleanup to fire on every re-render,
  // killing the WebSocket mid-session.

  // ── Derived State ────────────────────────────────────

  const overallConnState: ConnectionState = (() => {
    if (tabConnState === "listening" || micConnState === "listening") return "listening";
    if (tabConnState === "error" && micConnState === "error") return "error";
    if (tabConnState === "connecting" || micConnState === "connecting") return "connecting";
    if (tabConnState === "connected" || micConnState === "connected") return "connected";
    return "offline";
  })();

  const hintForQuestion = useCallback((q: string) => hints.find(h => h.question === reformulateQuestion(q) || h.question === q), [hints]);

  // ═══════════════════════════════════════════════════════
  //  RENDER
  // ═══════════════════════════════════════════════════════

  // ── UI: Consent Overlay ──────────────────────────────

  if (!consentGiven) {
    return (
      <div className="flex flex-col h-full items-center justify-center p-6 max-w-lg mx-auto text-center space-y-6">
        <div className="text-5xl">🎙</div>
        <h2 className="text-xl font-bold text-foreground">AI Interview Assistant</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          This tool captures audio from your browser tab and/or microphone to provide real-time
          interview coaching via Deepgram transcription. Transcripts and AI-generated feedback are saved to your account.
        </p>

        {audioMode === "relay" ? (
          <div className="rounded-xl p-3 text-sm w-full bg-green-50 border border-green-200 text-green-700">
            🔊 High-quality mode — Deepgram relay connected for real-time transcription
          </div>
        ) : (
          <div className="rounded-xl p-4 text-sm w-full bg-amber-50 border-2 border-amber-400 text-amber-800 space-y-2">
            <div className="font-bold">⚠️ Relay Server Unavailable</div>
            <div>Live transcription and AI coaching require the relay server for real-time audio processing.</div>
            <div className="text-xs font-mono bg-amber-100 rounded px-2 py-1">Run: <strong>npm run dev</strong> (single command starts both)</div>
            <div className="text-xs">Without the relay, tab audio transcription will not work and microphone will use less accurate browser speech recognition.</div>
          </div>
        )}

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800 text-left space-y-2 w-full">
          <p className="font-semibold">⚠️ Before you start:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>When the share dialog opens, <strong>check &quot;Share tab audio&quot;</strong> to capture the interviewer&apos;s voice</li>
            <li>If using microphone, your voice will be transcribed and scored</li>
            <li>Recording/transcription is active — ensure you have consent if recording others</li>
          </ul>
        </div>

        <div className="w-full space-y-3">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Audio Sources</div>

          <label className="flex items-center gap-3 p-3 bg-white border border-border rounded-xl cursor-pointer hover:bg-accent/50">
            <input
              type="checkbox"
              checked={streamConfig.tabAudio}
              onChange={e => setStreamConfig(prev => ({ ...prev, tabAudio: e.target.checked }))}
              className="w-4 h-4 accent-primary"
            />
            <div className="text-left">
              <div className="text-sm font-medium">Tab Audio (Interviewer)</div>
              <div className="text-xs text-muted-foreground">Captures the other party&apos;s voice from your browser tab</div>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3 bg-white border border-border rounded-xl cursor-pointer hover:bg-accent/50">
            <input
              type="checkbox"
              checked={streamConfig.microphone}
              onChange={e => setStreamConfig(prev => ({ ...prev, microphone: e.target.checked }))}
              className="w-4 h-4 accent-primary"
            />
            <div className="text-left">
              <div className="text-sm font-medium">Microphone (Candidate)</div>
              <div className="text-xs text-muted-foreground">Captures your voice for answer scoring</div>
            </div>
          </label>
        </div>

        {!streamConfig.tabAudio && !streamConfig.microphone && (
          <p className="text-xs text-red-600">Select at least one audio source to continue.</p>
        )}

        <button
          onClick={() => setConsentGiven(true)}
          disabled={!streamConfig.tabAudio && !streamConfig.microphone}
          className="w-full bg-gradient-brand text-white py-3 rounded-xl font-semibold hover:opacity-90 disabled:opacity-40 transition-opacity"
        >
          I Understand — Continue
        </button>
      </div>
    );
  }

  // ── UI: Main Coach Interface ─────────────────────────

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="flex items-center gap-2.5 px-3 py-2 bg-white border-b border-border shrink-0 flex-wrap">
        {/* Audio mode badge */}
        {audioMode && (
          audioMode === "relay" ? (
            <span className="text-[9px] px-1.5 py-0.5 rounded-full font-medium bg-green-100 text-green-700">
              Relay
            </span>
          ) : (
            <span className="text-[10px] px-2 py-1 rounded-md font-semibold bg-amber-100 text-amber-800 border border-amber-300">
              ⚠️ Browser Mode — No Transcription
            </span>
          )
        )}

        {/* Connection indicators */}
        {streamConfig.tabAudio && (
          <div className="flex items-center gap-1.5">
            <span className={cn("w-2 h-2 rounded-full shrink-0",
              tabConnState === "listening" && "bg-red-500 animate-pulse-soft",
              tabConnState === "connected" && "bg-green-500",
              tabConnState === "connecting" && "bg-amber-500 animate-pulse-soft",
              tabConnState === "error" && "bg-red-500",
              tabConnState === "offline" && "bg-gray-300")} />
            <span className="text-[10px] text-muted-foreground font-medium">Tab</span>
            {audioMode === "browser" && tabConnState === "listening" && (
              <span className="text-[9px] text-amber-600">(VU only)</span>
            )}
          </div>
        )}
        {streamConfig.microphone && (
          <div className="flex items-center gap-1.5">
            <span className={cn("w-2 h-2 rounded-full shrink-0",
              micConnState === "listening" && "bg-red-500 animate-pulse-soft",
              micConnState === "connected" && "bg-green-500",
              micConnState === "connecting" && "bg-amber-500 animate-pulse-soft",
              micConnState === "error" && "bg-red-500",
              micConnState === "offline" && "bg-gray-300")} />
            <span className="text-[10px] text-muted-foreground font-medium">Mic</span>
          </div>
        )}
        <span className="text-border/50 shrink-0">|</span>
        <span className="text-[10px] text-muted-foreground font-medium">
          {overallConnState === "listening" ? "Listening" : overallConnState === "connected" ? "Ready" : overallConnState === "connecting" ? "Connecting…" : overallConnState === "error" ? "Error" : "Offline"}
        </span>

        {/* Browser mode speech recognition status */}
        {audioMode === "browser" && isRecording && streamConfig.microphone && (
          <>
            <span className="text-border/50 shrink-0">|</span>
            <span className={cn("text-[9px] font-medium", speechRec.isListening ? "text-green-600" : "text-amber-600")}>
              {speechRec.isListening ? "🎤 Listening" : "🎤 Paused"}
            </span>
          </>
        )}

        {/* Stream drop warnings */}
        {droppedStreams.size > 0 && (
          <span className="text-[10px] text-amber-600 font-medium">
            ⚠ {Array.from(droppedStreams).join(" + ")} stream dropped
          </span>
        )}

        {/* VU meters — visible during active recording */}
        {isRecording && (
          <span className="text-border/50 shrink-0">|</span>
        )}
        {isRecording && streamConfig.tabAudio && tabAnalyser && (
          <AudioLevelMeter analyserNode={tabAnalyser} active={isRecording} compact label="Tab" />
        )}
        {isRecording && streamConfig.microphone && micAnalyser && (
          <AudioLevelMeter analyserNode={micAnalyser} active={isRecording} compact label="Mic" />
        )}

        <div className="flex-1" />
        {!isRecording ? (
          <button onClick={handleStart} disabled={overallConnState === "connecting"} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary text-white hover:opacity-90 disabled:opacity-40 transition-opacity">▶ Start</button>
        ) : (
          <button onClick={handleStop} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors">⏹ Stop</button>
        )}
      </div>

      {/* Mic capture error display — branched by actual error type */}
      {micError && !isRecording && (
        <div className="mx-3 mt-2 p-3 bg-red-50 border border-red-200 rounded-lg text-xs space-y-1">
          <div className="font-semibold text-red-700">🎤 {micError.message}</div>
          <div className="text-red-600">{micError.recoveryHint}</div>
          {micError.type === "NotAllowedError" && (
            <div className="text-red-500 mt-1">
              Click the 🔒 lock icon → Site settings → Microphone → Allow. The page will detect the change automatically.
            </div>
          )}
          {micError.type === "NotReadableError" && (
            <div className="text-red-500 mt-1">
              Another browser tab or app may be using the microphone. Close it and try again.
            </div>
          )}
          {micError.type === "OverconstrainedError" && (
            <div className="text-red-500 mt-1">
              The requested audio constraints aren&apos;t supported. Try a different microphone.
            </div>
          )}
          <div className="flex gap-2 mt-1">
            <button
              onClick={async () => {
                setMicError(null);
                micCapture.clearError();
                clearRelayCache();
                const health = await checkRelayHealth();
                setRelayHealth(health);
                setAudioMode(health.available ? "relay" : "browser");
                handleStart();
              }}
              className="text-primary underline hover:no-underline font-medium"
            >
              🔄 Retry
            </button>
            <button
              onClick={() => { setMicError(null); micCapture.clearError(); }}
              className="text-red-500 underline hover:no-underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Speech recognition error (browser mode) */}
      {audioMode === "browser" && speechRec.error && !micError && (
        <div className="mx-3 mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs space-y-1">
          <div className="font-semibold text-amber-700">⚠️ Speech recognition error: {speechRec.error}</div>
          <div className="text-amber-600">
            {speechRec.error === "not-allowed"
              ? "Microphone permission was denied for speech recognition. Allow it in browser settings."
              : "Try stopping and restarting the session."}
          </div>
        </div>
      )}

      {/* No-signal diagnostic warning (layer B detection) */}
      {isRecording && noSignalWarning.size > 0 && (
        <div className="mx-3 mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs space-y-1">
          <div className="font-semibold text-amber-700">
            ⚠ No audio signal detected on: {Array.from(noSignalWarning).join(" + ")}
          </div>
          <div className="text-amber-700">
            {noSignalWarning.has("Interviewer") && (
              <span>Tab audio — check that &quot;Share tab audio&quot; was checked in the share dialog and the tab is playing audio. </span>
            )}
            {noSignalWarning.has("Candidate") && (
              <span>Microphone — check your mic isn&apos;t muted in system settings, ensure the correct device is selected, and try speaking louder. </span>
            )}
          </div>
        </div>
      )}

      {/* Main content: Transcript + Sidebar */}
      <div className="flex flex-1 overflow-hidden">
        {/* Transcript */}
        <div className="flex-1 overflow-y-auto p-3 text-sm leading-relaxed">
          {transcript.length === 0 && !isRecording && (
            <div className="text-center text-muted-foreground mt-20">
              <p className="font-medium mb-1">Click <strong>Start</strong> to begin transcribing</p>
              <p className="text-xs">
                {audioMode === "relay" && streamConfig.tabAudio
                  ? "Select a browser tab with your interview audio."
                  : "Speak into your microphone — your answers will be transcribed and scored."}
              </p>
              {audioMode === "relay" && streamConfig.tabAudio && (
                <p className="text-xs text-amber-600 mt-2">💡 When the share dialog opens, check &quot;Share tab audio&quot;</p>
              )}
            </div>
          )}
          {transcript.length === 0 && isRecording && <div className="text-center text-muted-foreground mt-20 animate-pulse-soft">Listening… transcript will appear as audio is detected.</div>}
          {[...transcript].reverse().map(line => {
            const hint = line.isQuestion ? hintForQuestion(line.text) : null;
            const qaScore = line.isQuestion ? qaPairs.find(qa => qa.questionText === reformulateQuestion(line.text) && qa.score !== null) : null;
            return (
              <div key={line.id}>
                <div className={cn("py-0.5", !line.isFinal && "text-muted-foreground/50", line.isQuestion && "font-medium")}>
                  <span className={cn("text-[10px] font-semibold mr-1.5",
                    line.speaker === "Interviewer" ? "text-blue-600" : "text-emerald-600"
                  )}>{line.speaker}:</span>
                  <span>{line.text}</span>{!line.isFinal && <span className="text-primary/40 ml-0.5">…</span>}
                </div>
                {hint && (
                  <div className="ml-4 mb-1.5 pl-3 py-1.5 border-l-[3px] border-l-amber-400 bg-amber-50/50 rounded-r text-xs text-muted-foreground">
                    <span className="text-[9px] font-semibold text-amber-600 uppercase tracking-wide mr-1.5">💡 Hint</span>{hint.answer}
                  </div>
                )}
                {qaScore && qaScore.score !== null && (
                  <div className="ml-4 mb-1.5 pl-3 py-1 border-l-[3px] border-l-emerald-400 bg-emerald-50/50 rounded-r text-xs">
                    <span className={cn("font-bold", (qaScore.score ?? 0) >= 80 ? "text-emerald-600" : (qaScore.score ?? 0) >= 60 ? "text-amber-600" : "text-red-600")}>
                      Score: {qaScore.score}/100
                    </span>
                    {qaScore.scoreRationale && (
                      <span className="text-muted-foreground ml-1">— {qaScore.scoreRationale.slice(0, 100)}{qaScore.scoreRationale.length > 100 ? "…" : ""}</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Sidebar: Hints + Scores */}
        <div className="w-[320px] flex flex-col border-l border-border bg-muted/20 shrink-0">
          <div className="px-3 py-2 border-b border-border shrink-0">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">💡 Hints ({hints.length}) · 📊 Scores ({qaPairs.filter(qa => qa.score !== null).length})</span>
          </div>
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {hints.length === 0 && qaPairs.filter(qa => qa.score !== null).length === 0
              ? <div className="text-center text-muted-foreground mt-16 text-xs">💡 Answer hints appear here<br />when the interviewer asks a question.</div>
              : null}
            {hints.map(h => {
              const matchedQa = qaPairs.find(qa => qa.questionText === h.question && qa.score !== null);
              return (
                <div key={h.id} className="bg-white border border-border rounded-xl border-l-[3px] border-l-amber-400 p-3">
                  <div className="text-[9px] font-semibold text-amber-600 uppercase tracking-wide mb-1.5">Answer Hint</div>
                  <div className="text-xs font-medium text-foreground mb-2 pb-2 border-b border-border">{h.question}</div>
                  <div className="text-xs leading-relaxed text-muted-foreground">{h.answer}</div>
                  {matchedQa && matchedQa.score !== null && (
                    <div className="mt-2 pt-2 border-t border-border text-xs">
                      <span className={cn("font-bold", matchedQa.score >= 80 ? "text-emerald-600" : matchedQa.score >= 60 ? "text-amber-600" : "text-red-600")}>
                        Your Score: {matchedQa.score}/100
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom stats */}
      <div className="flex items-center gap-3 px-3 py-1.5 bg-white border-t border-border text-[10px] text-muted-foreground shrink-0">
        <span>Utts: <strong className="text-foreground">{stats.utterances}</strong></span>
        <span>Questions: <strong className="text-foreground">{stats.questions}</strong></span>
        <span>Hints: <strong className="text-foreground">{stats.hints}</strong></span>
        <span>Scores: <strong className="text-foreground">{qaPairs.filter(qa => qa.score !== null).length}</strong></span>
        <span className="ml-auto">
          {audioMode === "browser" && "Browser "}
          {streamConfig.tabAudio && "Tab"}{streamConfig.tabAudio && streamConfig.microphone && " + "}{streamConfig.microphone && "Mic"}
        </span>
      </div>

      {/* Session Summary Modal */}
      {showSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowSummary(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full mx-4 p-6 space-y-4 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="text-center">
              <div className="text-3xl mb-2">{summaryStatus === "completed" ? "🎉" : summaryStatus === "failed" ? "⚠️" : "⏳"}</div>
              <h2 className="text-lg font-bold text-foreground">
                {summaryStatus === "completed" ? "Session Complete" : summaryStatus === "failed" ? "Summary Failed" : "Generating Summary…"}
              </h2>
            </div>

            {summaryStatus === "generating" && (
              <div className="flex items-center justify-center py-8">
                <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                <span className="ml-3 text-sm text-muted-foreground">Analyzing your session…</span>
              </div>
            )}

            {summaryStatus === "failed" && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground text-center">
                  Summary generation failed. This can happen due to API limits or network issues.
                  Your session data has been saved and you can retry the summary from session history.
                </p>
                <button
                  onClick={retrySummary}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold bg-primary text-white hover:opacity-90 transition-opacity"
                >
                  🔄 Retry Summary
                </button>
              </div>
            )}

            {summaryStatus === "completed" && summary && (
              <>
                <div className="flex justify-center">
                  <div className={cn(
                    "w-24 h-24 rounded-full flex flex-col items-center justify-center border-4",
                    summary.overallScore >= 80 ? "border-emerald-500 bg-emerald-50" :
                    summary.overallScore >= 60 ? "border-amber-500 bg-amber-50" :
                    "border-red-500 bg-red-50"
                  )}>
                    <div className={cn("text-2xl font-bold",
                      summary.overallScore >= 80 ? "text-emerald-600" :
                      summary.overallScore >= 60 ? "text-amber-600" :
                      "text-red-600"
                    )}>{summary.overallScore}</div>
                    <div className="text-[10px] text-muted-foreground">/100</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: "Questions", value: stats.questions },
                    { label: "Hints", value: stats.hints },
                    { label: "Scores", value: qaPairs.filter(qa => qa.score !== null).length },
                  ].map(s => (
                    <div key={s.label} className="bg-muted/30 rounded-xl p-2">
                      <div className="text-[10px] text-muted-foreground">{s.label}</div>
                      <div className="text-lg font-bold text-foreground">{s.value}</div>
                    </div>
                  ))}
                </div>

                {summary.strengths.length > 0 && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                    <div className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wide mb-2">✅ Strengths</div>
                    <ul className="space-y-1">
                      {summary.strengths.map((s, i) => (
                        <li key={i} className="text-xs text-emerald-800">• {s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {summary.weaknesses.length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                    <div className="text-[10px] font-semibold text-amber-600 uppercase tracking-wide mb-2">⚠️ Areas to Improve</div>
                    <ul className="space-y-1">
                      {summary.weaknesses.map((w, i) => (
                        <li key={i} className="text-xs text-amber-800">• {w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {summary.improvementSuggestions.length > 0 && (
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                    <div className="text-[10px] font-semibold text-blue-600 uppercase tracking-wide mb-2">💡 Suggestions</div>
                    <ul className="space-y-1">
                      {summary.improvementSuggestions.map((s, i) => (
                        <li key={i} className="text-xs text-blue-800">• {s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {qaPairs.filter(qa => qa.score !== null).length > 0 && (
                  <div>
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">Per-Question Scores</div>
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {qaPairs.filter(qa => qa.score !== null).map((qa, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs bg-muted/20 rounded-lg px-2 py-1.5">
                          <span className={cn("font-bold shrink-0",
                            (qa.score ?? 0) >= 80 ? "text-emerald-600" :
                            (qa.score ?? 0) >= 60 ? "text-amber-600" :
                            "text-red-600"
                          )}>{qa.score}</span>
                          <span className="text-muted-foreground truncate">{qa.questionText}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            <button onClick={() => setShowSummary(false)} className="w-full py-2.5 rounded-xl text-sm font-semibold bg-primary text-white hover:opacity-90 transition-opacity">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
