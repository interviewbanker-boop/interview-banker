// ============================================================
// InterviewBanker — Content Watermarking
// Embeds invisible per-user markers into served text content
// for leak tracing. Uses zero-width character sequences.
//
// watermarked = watermarkContent(text, userId)
// { userId, timestamp } = extractWatermark(text) | null
//
// IMPORTANT: This is a DETECTIVE control, not a PREVENTATIVE one.
// It won't stop scraping, but if content appears republished
// elsewhere, the watermark identifies which account it came from.
// ============================================================

// Zero-width characters used for encoding
const ZWJ = "‍";  // Zero-Width Joiner
const ZWNJ = "‌"; // Zero-Width Non-Joiner

// Sentinel prefix/suffix — makes extraction reliable even with partial content
const SENTINEL = "‌‍‌‍"; // ZWNJ-ZWJ-ZWNJ-ZWJ

/**
 * Encode a string into a sequence of zero-width characters.
 * Each character in the input is converted to its charCode,
 * which is then represented as a binary string using ZWJ=1, ZWNJ=0.
 */
function encodeBinary(input: string): string {
  let result = "";
  for (let i = 0; i < input.length; i++) {
    const charCode = input.charCodeAt(i);
    // Encode each bit of the 16-bit charCode
    for (let bit = 15; bit >= 0; bit--) {
      result += (charCode >> bit) & 1 ? ZWJ : ZWNJ;
    }
  }
  return result;
}

/**
 * Decode a zero-width character sequence back into a string.
 */
function decodeBinary(zwString: string): string {
  let result = "";
  let charCode = 0;
  let bitCount = 0;

  for (let i = 0; i < zwString.length; i++) {
    if (zwString[i] === ZWJ) {
      charCode = (charCode << 1) | 1;
    } else if (zwString[i] === ZWNJ) {
      charCode = charCode << 1;
    } else {
      continue; // Skip non-zero-width characters
    }
    bitCount++;

    if (bitCount === 16) {
      result += String.fromCharCode(charCode);
      charCode = 0;
      bitCount = 0;
    }
  }

  return result;
}

/**
 * Create a watermark payload and embed it into text content.
 *
 * @param content — The text to watermark (question text, answer, etc.)
 * @param userId — The authenticated user's UID
 * @returns The watermarked content (visually identical to original)
 */
export function watermarkContent(content: string, userId: string): string {
  if (!content || !userId) return content;

  const timestamp = Date.now().toString(36);
  const payload = `${userId}|${timestamp}`;
  const encoded = encodeBinary(payload);

  // Embed at the end of the content with a sentinel for reliable extraction
  return content + SENTINEL + encoded + SENTINEL;
}

/**
 * Extract a watermark from text content and decode the payload.
 *
 * @param content — Potentially watermarked text
 * @returns { userId, timestamp } or null if no watermark found
 */
export function extractWatermark(content: string): { userId: string; timestamp: number } | null {
  if (!content) return null;

  // Look for sentinel markers
  const startIdx = content.indexOf(SENTINEL);
  if (startIdx === -1) return null;

  const endIdx = content.indexOf(SENTINEL, startIdx + SENTINEL.length);
  if (endIdx === -1) return null;

  const encoded = content.slice(startIdx + SENTINEL.length, endIdx);
  if (encoded.length === 0) return null;

  try {
    const payload = decodeBinary(encoded);
    const parts = payload.split("|");
    if (parts.length !== 2) return null;

    const userId = parts[0];
    const timestamp = parseInt(parts[1], 36);
    if (!userId || isNaN(timestamp)) return null;

    return { userId, timestamp };
  } catch {
    return null;
  }
}

/**
 * Recursively watermark all string fields in an object.
 * Only touches string values; skips non-string fields.
 *
 * @param obj — Object whose string values should be watermarked
 * @param userId — Authenticated user UID
 * @param fields — Optional: only watermark specific field names (e.g. ["text", "explanation"])
 */
export function watermarkResponse<T extends Record<string, unknown>>(
  obj: T,
  userId: string,
  fields?: string[]
): T {
  if (!obj || !userId) return obj;

  // Work with a plain record internally to avoid TS generic indexing issues
  const result = { ...obj } as Record<string, unknown>;
  for (const key of Object.keys(result)) {
    const value = result[key];
    if (typeof value === "string") {
      if (!fields || fields.includes(key)) {
        result[key] = watermarkContent(value, userId);
      }
    } else if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      result[key] = watermarkResponse(
        value as Record<string, unknown>,
        userId,
        fields
      );
    }
  }
  return result as T;
}

/**
 * Strip watermarks from content (for display, if ever needed).
 */
export function stripWatermark(content: string): string {
  if (!content) return content;

  const startIdx = content.indexOf(SENTINEL);
  if (startIdx === -1) return content;

  const endIdx = content.indexOf(SENTINEL, startIdx + SENTINEL.length);
  if (endIdx === -1) return content;

  return content.slice(0, startIdx) + content.slice(endIdx + SENTINEL.length);
}
