// POST /api/interviews/feedback
// Accepts { transcript, question, category, difficulty } — returns AI feedback

import { NextRequest, NextResponse } from "next/server";
import { generateFeedback, isClaudeConfigured } from "@/lib/claude-feedback";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { transcript, question, category, difficulty } = body;

    if (!transcript || !question) {
      return NextResponse.json(
        { error: "Missing required fields: transcript, question" },
        { status: 400 }
      );
    }

    if (!transcript || transcript.trim().length < 10) {
      return NextResponse.json(
        { error: "Transcript is too short for meaningful feedback" },
        { status: 400 }
      );
    }

    const feedback = await generateFeedback(
      transcript,
      question,
      category || "general",
      difficulty || "Analyst"
    );

    return NextResponse.json({
      success: true,
      feedback,
      modelUsed: isClaudeConfigured() ? "claude" : "fallback",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Feedback generation failed";
    console.error("Feedback API error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
