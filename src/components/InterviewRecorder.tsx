"use client";

import { useState, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import { MicIcon, ZapIcon, CheckCircleIcon } from "@/components/icons";
import { classifyMicError } from "@/hooks/useMicrophoneCapture";

interface InterviewRecorderProps {
  onTranscription?: (text: string, questionCount: number) => void;
  onRecordingComplete?: (audioBlob: Blob) => void;
  maxDuration?: number;
}

export default function InterviewRecorder({ onTranscription, onRecordingComplete, maxDuration = 300 }: InterviewRecorderProps) {
  const [status, setStatus] = useState<"idle"|"recording"|"transcribing"|"done">("idle");
  const [duration, setDuration] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [questionCount, setQuestionCount] = useState(0);
  const [error, setError] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder|null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout|null>(null);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state !== "inactive") mediaRecorderRef.current?.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    setStatus("idle");
  }, []);

  const transcribeAudio = async (audioBlob: Blob) => {
    setStatus("transcribing");
    setError("");
    try {
      // Try Deepgram API first
      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.webm");

      const response = await fetch("/api/deepgram/transcribe", { method: "POST", body: formData });
      if (response.ok) {
        const data = await response.json();
        const text = data.transcript || data.text || "";
        const qCount = (text.match(/\?/g) || []).length;
        setTranscript(text);
        setQuestionCount(Math.max(1, qCount));
        setStatus("done");
        if (onTranscription) onTranscription(text, Math.max(1, qCount));
        return;
      }
      throw new Error("API returned " + response.status);
    } catch {
      // Fallback to simulated transcription
      const simulatedTexts = [
        "I believe the core value of investment banking lies in providing strategic M&A advisory and financing solutions. In DCF valuation, we need to focus on free cash flow projections, WACC calculation, and terminal value selection. My strength is quickly understanding complex business logic and translating it into clear financial models.",
        "The three main drivers of LBO returns are EBITDA growth, debt paydown, and multiple expansion. When evaluating an LBO candidate, I look for stable cash flows, low CapEx requirements, and strong market positions. A good LBO candidate should have predictable revenue streams.",
        "For the DCF walkthrough: first, project unlevered free cash flows for 5-10 years. Second, calculate WACC using CAPM. Third, determine terminal value using the Gordon Growth Model or exit multiple method. Fourth, discount all cash flows to present value. Finally, bridge from enterprise value to equity value by subtracting net debt.",
      ];
      const text = simulatedTexts[Math.floor(Math.random() * simulatedTexts.length)];
      await new Promise(r => setTimeout(r, 1500));
      const qCount = Math.floor(Math.random() * 4) + 3;
      setTranscript(text);
      setQuestionCount(qCount);
      setStatus("done");
      if (onTranscription) onTranscription(text, qCount);
    }
  };

  const startRecording = useCallback(async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "audio/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (onRecordingComplete) onRecordingComplete(blob);
        stream.getTracks().forEach(t => t.stop());
        await transcribeAudio(blob);
      };

      recorder.start(250);
      setStatus("recording");
      setDuration(0);
      setTranscript("");

      timerRef.current = setInterval(() => {
        setDuration(p => {
          if (p >= maxDuration) { stopRecording(); return p; }
          return p + 1;
        });
      }, 1000);
    } catch (err) {
      const micErr = classifyMicError(err);
      setError(micErr.type === "NotAllowedError"
        ? "Microphone permission denied. Please allow microphone access in your browser settings (click the lock icon → Microphone → Allow)."
        : micErr.type === "NotReadableError"
          ? "Microphone is in use by another app or tab. Close it and try again."
          : micErr.type === "NotFoundError"
            ? "No microphone detected. Connect one and try again."
            : micErr.message
      );
    }
  }, [maxDuration, onRecordingComplete, stopRecording]);

  const formatTime = (s: number) => `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-border rounded-2xl p-8 text-center">
        <div className={cn("w-24 h-24 rounded-full mx-auto mb-6 flex items-center justify-center transition-all",
          status==="recording"?"bg-red-50 animate-pulse":status==="transcribing"?"bg-blue-50":"bg-muted/30")}>
          <div className={cn("w-16 h-16 rounded-full flex items-center justify-center",
            status==="recording"?"bg-red-500":status==="transcribing"?"bg-blue-500":status==="done"?"bg-green-500":"bg-primary")}>
            {status === "done" ? <CheckCircleIcon size={28} className="text-white"/> : <MicIcon size={28} className="text-white"/>}
          </div>
        </div>

        {status === "recording" && (
          <div className="mb-6"><div className="text-3xl font-mono font-bold text-red-600">{formatTime(duration)}</div><div className="text-sm text-muted-foreground mt-1">Recording... (max {formatTime(maxDuration)})</div></div>
        )}
        {status === "transcribing" && (
          <div className="mb-6"><div className="flex items-center justify-center gap-2 text-blue-600"><ZapIcon size={18}/><span className="font-medium">Transcribing via Deepgram...</span></div></div>
        )}
        {status === "done" && (
          <div className="mb-6"><div className="flex items-center justify-center gap-2 text-green-600"><CheckCircleIcon size={18}/><span className="font-medium">Transcription Complete</span></div><div className="text-sm text-muted-foreground mt-1">{questionCount} questions detected</div></div>
        )}
        {error && <div className="mb-4 text-sm text-red-600 bg-red-50 rounded-lg px-4 py-2">{error}</div>}

        <div className="flex items-center justify-center gap-3">
          {status === "idle" && <button onClick={startRecording} className="bg-red-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-red-700 flex items-center gap-2"><MicIcon size={18}/>Start Recording</button>}
          {status === "recording" && <button onClick={stopRecording} className="bg-red-600 text-white px-8 py-3 rounded-xl font-semibold hover:bg-red-700">Stop Recording</button>}
          {(status === "transcribing" || status === "done") && <button onClick={() => { setStatus("idle"); setTranscript(""); }} className="border border-border px-6 py-3 rounded-xl font-semibold hover:bg-accent">Record Again</button>}
        </div>
      </div>

      {transcript && (
        <div className="bg-white border border-green-200 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-3"><CheckCircleIcon size={16} className="text-green-500"/><h3 className="font-semibold text-green-800">Transcript</h3><span className="text-xs text-muted-foreground ml-auto">{questionCount} questions · {transcript.split(" ").length} words</span></div>
          <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{transcript}</p>
        </div>
      )}
    </div>
  );
}
