// ============================================================
// InterviewBanker — Deepgram Voice-to-Text Service
// REST API integration for real-time and batch audio transcription.
// API Key: configured in .env.local as NEXT_PUBLIC_DEEPGRAM_API_KEY
// ============================================================

export interface DeepgramTranscriptionResult {
  transcript: string;
  confidence: number;
  words: DeepgramWord[];
  duration: number;
  channels?: number;
}

export interface DeepgramWord {
  word: string;
  start: number;
  end: number;
  confidence: number;
  punctuated_word?: string;
  speaker?: number;
}

interface DeepgramAPIResponse {
  results?: {
    channels?: Array<{
      alternatives: Array<{
        transcript: string;
        confidence: number;
        words: Array<{
          word: string;
          start: number;
          end: number;
          confidence: number;
          punctuated_word?: string;
          speaker?: number;
        }>;
      }>;
    }>;
  };
  metadata?: {
    duration: number;
    channels?: number;
  };
}

const DEEPGRAM_API_URL = "https://api.deepgram.com/v1/listen";

function getApiKey(): string {
  return process.env.DEEPGRAM_API_KEY || process.env.NEXT_PUBLIC_DEEPGRAM_API_KEY || "";
}

export function isDeepgramConfigured(): boolean {
  const key = getApiKey();
  return key.length > 10 && key !== "";
}

/**
 * Transcribe audio from a publicly accessible URL using Deepgram.
 * Best for batch processing of uploaded files.
 */
export async function transcribeAudioUrl(
  audioUrl: string,
  options?: { language?: string; detectSpeaker?: boolean }
): Promise<DeepgramTranscriptionResult> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("Deepgram API key not configured");

  const params = new URLSearchParams({
    model: "nova-3",
    smart_format: "true",
    punctuate: "true",
  });

  if (options?.language) params.set("language", options.language);
  if (options?.detectSpeaker) params.set("diarize", "true");

  const response = await fetch(`${DEEPGRAM_API_URL}?${params.toString()}`, {
    method: "POST",
    headers: {
      Authorization: `Token ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url: audioUrl }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Deepgram API error ${response.status}: ${errorText}`);
  }

  const data: DeepgramAPIResponse = await response.json();
  return formatResult(data);
}

/**
 * Transcribe raw audio buffer directly via Deepgram.
 * Best for real-time recording uploads.
 */
export async function transcribeAudioBuffer(
  audioBuffer: Buffer | ArrayBuffer,
  mimetype = "audio/webm",
  options?: { language?: string; detectSpeaker?: boolean }
): Promise<DeepgramTranscriptionResult> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("Deepgram API key not configured");

  const params = new URLSearchParams({
    model: "nova-3",
    smart_format: "true",
    punctuate: "true",
  });

  if (options?.language) params.set("language", options.language);
  if (options?.detectSpeaker) params.set("diarize", "true");

  const response = await fetch(`${DEEPGRAM_API_URL}?${params.toString()}`, {
    method: "POST",
    headers: {
      Authorization: `Token ${apiKey}`,
      "Content-Type": mimetype,
    },
    body: Buffer.from(
      audioBuffer instanceof ArrayBuffer
        ? new Uint8Array(audioBuffer)
        : new Uint8Array(audioBuffer.buffer, audioBuffer.byteOffset, audioBuffer.byteLength)
    ),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Deepgram API error ${response.status}: ${errorText}`);
  }

  const data: DeepgramAPIResponse = await response.json();
  return formatResult(data);
}

/**
 * Transcribe audio sent as a base64-encoded string.
 */
export async function transcribeBase64(
  base64Audio: string,
  mimetype = "audio/webm",
  options?: { language?: string; detectSpeaker?: boolean }
): Promise<DeepgramTranscriptionResult> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("Deepgram API key not configured");

  const binaryStr = atob(base64Audio);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }

  const params = new URLSearchParams({
    model: "nova-3",
    smart_format: "true",
    punctuate: "true",
  });

  if (options?.language) params.set("language", options.language);
  if (options?.detectSpeaker) params.set("diarize", "true");

  const response = await fetch(`${DEEPGRAM_API_URL}?${params.toString()}`, {
    method: "POST",
    headers: {
      Authorization: `Token ${apiKey}`,
      "Content-Type": mimetype,
    },
    body: bytes.buffer,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Deepgram API error ${response.status}: ${errorText}`);
  }

  const data: DeepgramAPIResponse = await response.json();
  return formatResult(data);
}

function formatResult(data: DeepgramAPIResponse): DeepgramTranscriptionResult {
  const channel = data.results?.channels?.[0];
  const alternative = channel?.alternatives?.[0];

  return {
    transcript: alternative?.transcript || "",
    confidence: alternative?.confidence || 0,
    words: (alternative?.words || []).map((w) => ({
      word: w.word,
      start: w.start,
      end: w.end,
      confidence: w.confidence,
      punctuated_word: w.punctuated_word,
      speaker: w.speaker,
    })),
    duration: data.metadata?.duration || 0,
    channels: data.metadata?.channels,
  };
}
