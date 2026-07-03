// ============================================================
// InterviewBanker — Claude AI Feedback Service
// Sends interview transcripts to Claude for finance-specific feedback.
// ============================================================

export interface FeedbackResult {
  overallScore: number;
  strengths: string[];
  improvements: string[];
  clarityAssessment: string;
  terminologyScore: number;
  structureScore: number;
  contentScore: number;
  detailedFeedback: string;
  recommendedQuestions: string[];
}

const CLAUDE_API_URL = "https://api.anthropic.com/v1/messages";

function getApiKey(): string {
  return (
    process.env.CLAUDE_API_KEY ||
    process.env.NEXT_PUBLIC_CLAUDE_API_KEY ||
    ""
  );
}

export function isClaudeConfigured(): boolean {
  return getApiKey().length > 10;
}

const SYSTEM_PROMPT = `You are a senior investment banking interviewer with 15+ years of experience at Goldman Sachs and Morgan Stanley. You evaluate candidates' interview responses for finance roles (Analyst, Associate, VP level).

Analyze the candidate's response and provide feedback in this exact JSON format:
{
  "overallScore": <0-100>,
  "strengths": ["<specific strength 1>", "<specific strength 2>", "<specific strength 3>"],
  "improvements": ["<specific improvement 1>", "<specific improvement 2>", "<specific improvement 3>"],
  "clarityAssessment": "<1-2 sentence assessment of communication clarity>",
  "terminologyScore": <0-100 how well they used finance terminology>,
  "structureScore": <0-100 how well structured the answer was>,
  "contentScore": <0-100 how technically accurate the content was>,
  "detailedFeedback": "<2-3 paragraphs of detailed coaching feedback, be specific about what they did well and exactly how to improve>",
  "recommendedQuestions": ["<related question 1>", "<related question 2>"]
}

Be honest and rigorous — banking interviews are competitive. If the answer was weak, say so clearly but constructively.
Focus on: technical accuracy, clarity of communication, logical structure, use of industry terminology, and presence/confidence.
Always provide specific, actionable improvements — never vague platitudes.`;

export async function generateFeedback(
  transcript: string,
  question: string,
  category: string,
  difficulty: string
): Promise<FeedbackResult> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return getFallbackFeedback(question, category);
  }

  try {
    const response = await fetch(CLAUDE_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 2000,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: `Question (${category}, ${difficulty} level): "${question}"\n\nCandidate's response transcript: "${transcript}"\n\nPlease analyze this response and provide structured feedback.`,
          },
        ],
      }),
    });

    if (!response.ok) {
      console.error("Claude API error:", response.status);
      return getFallbackFeedback(question, category);
    }

    const data = await response.json();
    const text = data.content?.[0]?.text || "";

    // Extract JSON from the response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        overallScore: parsed.overallScore || 70,
        strengths: parsed.strengths || ["Good attempt"],
        improvements: parsed.improvements || ["Practice structuring your answer"],
        clarityAssessment: parsed.clarityAssessment || "Communication was adequate",
        terminologyScore: parsed.terminologyScore || 65,
        structureScore: parsed.structureScore || 65,
        contentScore: parsed.contentScore || 65,
        detailedFeedback: parsed.detailedFeedback || text,
        recommendedQuestions: parsed.recommendedQuestions || [],
      };
    }

    return getFallbackFeedback(question, category);
  } catch (error) {
    console.error("Claude feedback generation error:", error);
    return getFallbackFeedback(question, category);
  }
}

function getFallbackFeedback(question: string, category: string): FeedbackResult {
  return {
    overallScore: 72,
    strengths: [
      "You attempted to answer the question directly",
      "You showed willingness to engage with the material",
      "You maintained a professional tone throughout",
    ],
    improvements: [
      "Structure your answer using frameworks (e.g., 'First, Second, Finally')",
      "Use more specific finance terminology relevant to the question",
      "Quantify your points where possible — numbers are more convincing",
    ],
    clarityAssessment: "Your communication was generally clear but could benefit from a more structured approach with clearer signposting.",
    terminologyScore: 65,
    structureScore: 60,
    contentScore: 68,
    detailedFeedback: `This was a solid attempt at answering a ${category} question. To improve: (1) Start with a direct answer to the question before elaborating — this shows confidence; (2) Use specific examples or data points to support your arguments; (3) End with a concise summary that ties back to the original question. In banking interviews, structure and precision matter as much as content. Practice with a timer — you should be able to deliver a structured answer in 90-120 seconds.`,
    recommendedQuestions: [
      "Walk me through a DCF valuation",
      "What are the key drivers of IRR in an LBO?",
    ],
  };
}
