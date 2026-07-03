"""
Answer Hinter — Real-time question detection + knowledge-grounded hints.

Flow: utterance → local heuristic → (skip?) → Claude classify → KB retrieval → Claude hints
"""

import asyncio
import json
import logging
import re
import time
from typing import AsyncIterator, Optional

import anthropic
import httpx

from backend.knowledge_base import KnowledgeBase

logger = logging.getLogger(__name__)

# Quick local check — question words that suggest this is an interviewer question
QUESTION_STARTERS = (
    "tell me", "what", "how", "why", "describe", "explain", "walk me",
    "give me", "share", "can you", "could you", "do you", "have you",
    "are you", "what's", "how do", "what are", "tell us",
)

QUESTION_CLASSIFIER_PROMPT = """You are an interview assistant. Classify this utterance:

  A) "interviewer_question" — the interviewer asking a question that deserves a prepared answer
  B) "candidate_response" — the candidate answering or speaking
  C) "casual" — small talk, logistics, greetings, setup

Rules:
- Questions about experience, skills, scenarios, technical or behavioral topics → interviewer_question
- Candidate's own answers, stories, clarifications → candidate_response
- "Hello", scheduling, tech setup → casual

Utterance: "{utterance}"

Return ONLY one word: interviewer_question, candidate_response, or casual."""

HINT_SYSTEM_PROMPT = """You are an interview coach. Answer the following interview question in 2-3 sentences maximum. Be direct and technical. No preamble."""


class AnswerHinter:
    """Detects questions and generates knowledge-grounded answer hints."""

    def __init__(
        self, api_key: str, model: str = "claude-haiku-4-5-20251001",
        knowledge_base: Optional[KnowledgeBase] = None,
        min_utterance_length: int = 12,
        debounce_seconds: float = 2.5,
    ):
        # Use explicit base_url + verify=False to bypass corporate proxy redirects
        http_client = httpx.AsyncClient(verify=False)
        self.client = anthropic.AsyncAnthropic(
            api_key=api_key,
            base_url="https://api.anthropic.com",
            http_client=http_client,
        )
        self.model = model
        self.kb = knowledge_base or KnowledgeBase()
        self.min_utterance_length = min_utterance_length
        self.debounce_seconds = debounce_seconds
        self._job_context: str = ""
        self._last_classification_time: float = 0.0
        self._last_classification_result: str = ""

    def set_job_context(self, context: str):
        """Set the job description / interview context (Bug #4 fix)."""
        self._job_context = context.strip()
        logger.info(f"Hinter job context set ({len(self._job_context)} chars)")

    # ---- Question Detection ----

    async def classify_utterance(self, utterance: str) -> str:
        """
        Classify utterance. Local heuristic first, Claude API as fallback.
        DEBOUNCE REMOVED — was causing false negatives when first utterance
        was casual (blocked all subsequent questions for 2.5s).
        """
        text = utterance.strip()
        if len(text) < self.min_utterance_length:
            return "casual"

        # --- Local heuristic (instant, no API cost) ---
        has_q = text.rstrip().endswith("?")
        low = text.lower()

        # Strong: ends with ?
        if has_q:
            self._last_classification_time = time.monotonic()
            self._last_classification_result = "interviewer_question"
            return "interviewer_question"

        # Strong: starts with question word + reasonably long
        if any(low.startswith(q) for q in QUESTION_STARTERS):
            if len(text) > 20:
                self._last_classification_time = time.monotonic()
                self._last_classification_result = "interviewer_question"
                return "interviewer_question"

        # --- Claude classification (only for ambiguous cases) ---
        logger.info(f"    classify_utterance: calling Claude for \"{text[:60]}...\"")
        try:
            message = await self.client.messages.create(
                model=self.model, max_tokens=20, temperature=0.0,
                messages=[{
                    "role": "user",
                    "content": QUESTION_CLASSIFIER_PROMPT.format(utterance=text),
                }],
            )
            result = message.content[0].text.strip().lower()
            logger.info(f"    classify_utterance: Claude returned \"{result}\"")

            if "interviewer_question" in result:
                classification = "interviewer_question"
            elif "candidate_response" in result:
                classification = "candidate_response"
            else:
                classification = "casual"

            self._last_classification_time = time.monotonic()
            self._last_classification_result = classification
            return classification

        except Exception as e:
            logger.error(f"    classify_utterance: Claude FAILED: {e}")
            return "interviewer_question" if has_q else "casual"

    # ---- Hint Generation ----

    async def generate_answer(self, question: str) -> str:
        """
        Call claude-haiku-4-5-20251001 immediately with job context + KB.
        Returns the answer text (2-3 sentences max). Prints diagnostics at every step.
        """
        print(f"\n{'='*60}")
        print(f"QUESTION DETECTED: {question[:200]}")
        print(f"{'='*60}")

        # 1. KB retrieval
        print("  [1/4] Searching knowledge base...")
        kb_results = self.kb.search(question, top_k=5)
        print(f"  [1/4] KB returned {len(kb_results)} results")

        kb_context = self._format_kb_results(kb_results)

        # 2. Build prompt
        job_section = (
            f"JOB DESCRIPTION:\n{self._job_context}\n\n"
            if self._job_context else
            "(No job description provided.)\n\n"
        )
        kb_section = (
            f"REFERENCE MATERIALS:\n{kb_context}"
            if kb_context else
            "(No reference materials found.)"
        )

        user_message = (
            f"{job_section}"
            f"INTERVIEWER QUESTION: \"{question}\"\n\n"
            f"{kb_section}"
        )

        print(f"  [2/4] Calling Claude ({self.model})...")
        print(f"  [2/4] System prompt: {HINT_SYSTEM_PROMPT[:80]}...")
        print(f"  [2/4] User message length: {len(user_message)} chars")

        # 3. Call Claude — non-streaming for reliability
        try:
            print("  [3/4] CLAUDE CALLING...")
            message = await self.client.messages.create(
                model=self.model,
                max_tokens=256,
                temperature=0.3,
                system=HINT_SYSTEM_PROMPT,
                messages=[{"role": "user", "content": user_message}],
            )
            answer = message.content[0].text.strip()
            print(f"  [3/4] CLAUDE RESPONSE: {answer[:150]}...")
            print(f"  [3/4] Full response length: {len(answer)} chars")
            return answer

        except Exception as e:
            print(f"  [3/4] CLAUDE ERROR: {type(e).__name__}: {e}")
            import traceback
            traceback.print_exc()
            raise

    # ---- Helpers ----

    def _format_kb_results(self, results: list[dict]) -> str:
        if not results:
            return ""
        lines = []
        for i, r in enumerate(results, 1):
            lines.append(f"[Source {i}: {r['source_name']}] relevance={r['relevance_score']:.2f}")
            lines.append(r["text"]); lines.append("")
        return "\n".join(lines)

    def _parse_hints(self, raw: str) -> dict:
        """Parse Claude's response. Expects plain text short answer (2-3 sentences).
        Falls back to JSON extraction for backward compatibility."""
        text = raw.strip()
        # If it looks like plain text (no JSON braces), return as-is
        if not text.startswith("{") and not text.startswith("```"):
            return {"answer": text}
        # Try JSON for backward compatibility with old prompt format
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            pass
        m = re.search(r'```(?:json)?\s*([\s\S]*?)```', text)
        if m:
            try:
                return json.loads(m.group(1))
            except json.JSONDecodeError:
                pass
        m = re.search(r'\{[\s\S]*\}', text)
        if m:
            try:
                return json.loads(m.group(0))
            except json.JSONDecodeError:
                pass
        logger.warning(f"Hint parse fallback (plain text): {text[:200]}")
        return {"answer": text}
