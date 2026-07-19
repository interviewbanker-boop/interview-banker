// ── useSpeechRecognition ────────────────────────────────────
// React hook wrapping the Web Speech API (SpeechRecognition).
// Used as a fallback when the WebSocket relay server is
// unavailable — provides browser-native STT without needing
// Deepgram or a WebSocket connection.
//
// Supports Chrome, Edge, and Safari (Firefox does not support
// SpeechRecognition).

import { useState, useRef, useCallback, useEffect } from "react";

// TypeScript interface for the Web Speech API
interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent {
  error: string;
  message: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

export interface SpeechRecognitionState {
  /** Whether recognition is currently active. */
  isListening: boolean;
  /** The current final transcript text. */
  transcript: string;
  /** Interim (in-progress) transcript text. */
  interimTranscript: string;
  /** Last error message, or null. */
  error: string | null;
  /** Whether the browser supports SpeechRecognition. */
  isSupported: boolean;
}

export interface UseSpeechRecognitionReturn extends SpeechRecognitionState {
  /** Start listening for speech. */
  startListening: () => void;
  /** Stop listening for speech. */
  stopListening: () => void;
  /** Reset the transcript and error. */
  reset: () => void;
}

export function useSpeechRecognition(): UseSpeechRecognitionReturn {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const shouldRestartRef = useRef(false);
  const isSupported = typeof window !== "undefined" && (
    "SpeechRecognition" in window || "webkitSpeechRecognition" in window
  );

  const createRecognition = useCallback((): SpeechRecognitionInstance | null => {
    if (!isSupported) return null;

    const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) return null;

    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalText = "";
      let interimText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText += result[0].transcript;
        } else {
          interimText += result[0].transcript;
        }
      }

      if (finalText) {
        setTranscript(prev => {
          const updated = prev ? prev + " " + finalText.trim() : finalText.trim();
          return updated;
        });
        setInterimTranscript("");
      } else if (interimText) {
        setInterimTranscript(interimText);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.warn("[useSpeechRecognition] Error:", event.error, event.message);

      // "no-speech" is not a real error — just silence detected
      if (event.error === "no-speech") return;

      // "aborted" happens when we call .abort() — not an error
      if (event.error === "aborted") return;

      setError(event.error);
      setIsListening(false);
      shouldRestartRef.current = false;
    };

    recognition.onend = () => {
      setIsListening(false);

      // Auto-restart if we're supposed to keep listening
      // (SpeechRecognition stops after silence in some browsers)
      if (shouldRestartRef.current) {
        try {
          recognition.start();
          setIsListening(true);
        } catch {
          // If restart fails (e.g., in error state), give up
          shouldRestartRef.current = false;
        }
      }
    };

    recognition.onstart = () => {
      setIsListening(true);
    };

    return recognition;
  }, [isSupported]);

  const startListening = useCallback(() => {
    if (!isSupported) {
      setError("Speech recognition is not supported in this browser. Try Chrome or Edge.");
      return;
    }

    // Stop any existing recognition first
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch { /* ignore */ }
    }

    const recognition = createRecognition();
    if (!recognition) {
      setError("Failed to create speech recognition instance.");
      return;
    }

    recognitionRef.current = recognition;
    shouldRestartRef.current = true;
    setError(null);

    try {
      recognition.start();
    } catch (e) {
      console.error("[useSpeechRecognition] Failed to start:", e);
      setError("Failed to start speech recognition. Please try again.");
      shouldRestartRef.current = false;
    }
  }, [isSupported, createRecognition]);

  const stopListening = useCallback(() => {
    shouldRestartRef.current = false;
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* ignore */ }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript("");
  }, []);

  const reset = useCallback(() => {
    setTranscript("");
    setInterimTranscript("");
    setError(null);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      shouldRestartRef.current = false;
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch { /* ignore */ }
        recognitionRef.current = null;
      }
    };
  }, []);

  return {
    isListening,
    transcript,
    interimTranscript,
    error,
    isSupported,
    startListening,
    stopListening,
    reset,
  };
}
