"""
Claude-powered note extraction with streaming.

Takes completed utterance(s) from STT and extracts:
1. Structured interview notes (key points, skills, experience)
2. Suggested follow-up question

Runs both extractions in parallel for lowest latency.
Streams results token-by-token to the frontend via async generator.
"""

import json
import logging
import time
from typing import AsyncIterator, Optional

import anthropic
import httpx

logger = logging.getLogger(__name__)

# Prompt template for note extraction
EXTRACTION_SYSTEM_PROMPT = """You are an expert interview note-taker. Your job is to extract
structured, factual notes from interview responses. You are an aid to the human interviewer,
not an evaluator.

CRITICAL RULES:
1. Be precise and factual — capture what was actually said
2. Do NOT evaluate, judge, or score the candidate
3. Do NOT make up or infer information not explicitly stated
4. Distinguish between what was said vs what you're assuming
5. If the speaker corrects themselves mid-sentence, capture the corrected version
6. Flag only clear inconsistencies with earlier statements, not subjective judgments
7. For salary/compensation discussions, capture the exact figures mentioned
8. Keep notes concise — bullet points, not paragraphs"""

EXTRACTION_USER_TEMPLATE = """Job context: {job_context}

Recent conversation history (last few exchanges):
{context}

Latest response to extract notes from:
"{utterance}"

Return a JSON object with these fields:

{{
  "key_points": ["factual claim or important point made", ...],
  "skills_mentioned": ["specific skill, tool, or technology named", ...],
  "experience_details": "concrete experience, project, or achievement described — null if none",
  "compensation_mentioned": "exact compensation/salary figures discussed — null if none",
  "questions_asked": "questions the candidate asked — null if none",
  "follow_up_suggested": "one natural, conversational follow-up question — null if nothing worth following up",
  "flag": null
}}

For the flag field, ONLY set if there's a clear, objective issue:
- "inconsistency": the response contradicts something said earlier (cite both statements)
- "gap": the response avoids answering the question entirely
- null: everything is normal

Keep key_points concise (5-15 words each). Prefer under-extracting to over-extracting.
If unsure about a field, use null rather than guessing.

Return ONLY valid JSON — no preamble, no explanation."""

FOLLOWUP_SYSTEM_PROMPT = """You are an expert interviewer. Suggest ONE natural,
conversational follow-up question based on what the candidate just said.
The question should feel organic, not scripted. Do NOT suggest questions
that are already answered. Keep it under 20 words."""


class NoteExtractor:
    """Handles Claude API calls for note extraction with streaming."""

    def __init__(
        self,
        api_key: str,
        model: str = "claude-haiku-4-5-20251001",
        max_context_utterances: int = 5,
    ):
        self.client = anthropic.AsyncAnthropic(
            api_key=api_key,
            base_url="https://api.anthropic.com",
            http_client=httpx.AsyncClient(verify=False),
        )
        self.model = model
        self.max_context_utterances = max_context_utterances
        self._utterance_buffer: list[dict] = []  # [{speaker, text, timestamp}]
        self._job_context: str = ""

    def set_job_context(self, context: str):
        """Set the job description / interview context for the session."""
        self._job_context = context

    def add_utterance(self, speaker: str, text: str, timestamp_ms: float = 0.0):
        """Add an utterance to the rolling context buffer."""
        self._utterance_buffer.append({
            "speaker": speaker,
            "text": text,
            "timestamp_ms": timestamp_ms,
        })
        # Keep only recent context
        if len(self._utterance_buffer) > self.max_context_utterances * 2:
            self._utterance_buffer = self._utterance_buffer[
                -self.max_context_utterances:
            ]

    def _build_context(self, exclude_last: int = 0) -> str:
        """Build the recent conversation context string."""
        utterances = self._utterance_buffer[:-exclude_last] if exclude_last else self._utterance_buffer
        recent = utterances[-self.max_context_utterances:]
        if not recent:
            return "(start of conversation)"

        lines = []
        for u in recent:
            lines.append(f"[{u['speaker']}]: {u['text']}")
        return "\n".join(lines)

    async def extract_notes(
        self,
        utterance: str,
        utterance_id: str,
    ) -> AsyncIterator[dict]:
        """
        Extract structured notes from an utterance.

        Yields dicts:
          {"type": "notes_start", "utterance_id": str}
          {"type": "notes_delta", "utterance_id": str, "delta": str}
          {"type": "notes_complete", "utterance_id": str, "notes": dict, "latency_ms": float}
        """
        t_start = time.monotonic()
        context = self._build_context(exclude_last=1)

        user_message = EXTRACTION_USER_TEMPLATE.format(
            job_context=self._job_context or "No specific job context provided.",
            context=context,
            utterance=utterance,
        )

        # Yield start event so frontend can show loading indicator
        yield {"type": "notes_start", "utterance_id": utterance_id}

        try:
            full_response = ""
            async with self.client.messages.stream(
                model=self.model,
                max_tokens=1024,
                temperature=0.2,  # Low temp for factual extraction
                system=EXTRACTION_SYSTEM_PROMPT,
                messages=[{"role": "user", "content": user_message}],
            ) as stream:
                async for text in stream.text_stream:
                    full_response += text
                    yield {
                        "type": "notes_delta",
                        "utterance_id": utterance_id,
                        "delta": text,
                    }

            # Parse the JSON response
            notes = self._parse_notes(full_response)
            latency_ms = (time.monotonic() - t_start) * 1000

            yield {
                "type": "notes_complete",
                "utterance_id": utterance_id,
                "notes": notes,
                "latency_ms": round(latency_ms, 1),
            }

        except Exception as e:
            logger.error(f"Note extraction failed: {e}")
            yield {
                "type": "notes_complete",
                "utterance_id": utterance_id,
                "notes": {"error": str(e)},
                "latency_ms": (time.monotonic() - t_start) * 1000,
            }

    async def suggest_followup(
        self,
        utterance: str,
        utterance_id: str,
    ) -> dict:
        """
        Generate one follow-up question.
        Runs in parallel with extract_notes for lowest latency.
        """
        t_start = time.monotonic()

        try:
            message = await self.client.messages.create(
                model=self.model,
                max_tokens=128,
                temperature=0.7,  # Slightly higher for natural phrasing
                system=FOLLOWUP_SYSTEM_PROMPT,
                messages=[{
                    "role": "user",
                    "content": f"Candidate said: \"{utterance}\"\n\nSuggest one natural follow-up question:"
                }],
            )

            question = message.content[0].text.strip().strip('"')
            latency_ms = (time.monotonic() - t_start) * 1000

            return {
                "type": "follow_up",
                "utterance_id": utterance_id,
                "question": question,
                "latency_ms": round(latency_ms, 1),
            }
        except Exception as e:
            logger.error(f"Follow-up generation failed: {e}")
            return {
                "type": "follow_up",
                "utterance_id": utterance_id,
                "question": None,
                "error": str(e),
            }

    def _parse_notes(self, raw: str) -> dict:
        """Parse Claude's JSON response, handling common formatting issues."""
        try:
            # Try direct parse
            return json.loads(raw)
        except json.JSONDecodeError:
            pass

        # Try extracting from markdown code blocks
        import re
        match = re.search(r'```(?:json)?\s*([\s\S]*?)```', raw)
        if match:
            try:
                return json.loads(match.group(1))
            except json.JSONDecodeError:
                pass

        # Try finding JSON object bounds
        match = re.search(r'\{[\s\S]*\}', raw)
        if match:
            try:
                return json.loads(match.group(0))
            except json.JSONDecodeError:
                pass

        # Return raw text as fallback
        logger.warning(f"Could not parse Claude JSON response: {raw[:200]}")
        return {
            "key_points": [],
            "skills_mentioned": [],
            "experience_details": None,
            "compensation_mentioned": None,
            "questions_asked": None,
            "follow_up_suggested": None,
            "flag": None,
            "_raw_response": raw,
            "_parse_error": True,
        }
