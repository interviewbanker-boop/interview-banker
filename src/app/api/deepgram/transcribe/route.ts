// ============================================================
// InterviewBanker — POST /api/deepgram/transcribe
// Accepts audio upload (FormData) or base64 JSON, returns transcript.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { transcribeAudioBuffer, transcribeBase64, isDeepgramConfigured } from "@/lib/deepgram";

export async function POST(request: NextRequest) {
  if (!isDeepgramConfigured()) {
    return NextResponse.json(
      { error: "Deepgram API key not configured" },
      { status: 503 }
    );
  }

  try {
    const contentType = request.headers.get("content-type") || "";

    // ---- FormData upload (audio file) ----
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("audio") as File | null;
      const language = formData.get("language") as string | null;
      const detectSpeaker = formData.get("detectSpeaker") === "true";

      if (!file) {
        return NextResponse.json({ error: "No audio file provided" }, { status: 400 });
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const mimetype = file.type || "audio/webm";

      const result = await transcribeAudioBuffer(buffer, mimetype, {
        language: language || undefined,
        detectSpeaker,
      });

      return NextResponse.json({ success: true, ...result });
    }

    // ---- JSON body (base64 audio) ----
    const body = await request.json();
    const { audio: base64Audio, mimetype, language, detectSpeaker } = body;

    if (!base64Audio) {
      return NextResponse.json(
        { error: "Missing audio data. Send as FormData field 'audio' or JSON { audio: '<base64>' }" },
        { status: 400 }
      );
    }

    const result = await transcribeBase64(base64Audio, mimetype || "audio/webm");

    return NextResponse.json({ success: true, ...result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Transcription failed";
    console.error("Deepgram transcription error:", message);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
