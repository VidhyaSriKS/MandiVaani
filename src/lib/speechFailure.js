/* ============================================================================
 * Speech Failure Counter Rules
 * ---------------------------------------------------------------------------
 * Interruptions ("interrupted", "canceled", "aborted") are never counted as
 * failures. Only "no-speech", "low-confidence", or unparsed transcripts count.
 * Two countable failures in a row show the keypad.
 * ============================================================================ */

const COUNTABLE_CODES = new Set(["no-speech", "low-confidence", "unparsed"]);

export function isCountableSpeechFailure(code) {
  return COUNTABLE_CODES.has(String(code || "").toLowerCase());
}

export function nextFailureState({
  failureCount = 0,
  eventType,
  code = "",
  understood = false
}) {
  if (eventType === "new_question" || understood) {
    return { failureCount: 0, showKeypad: false };
  }

  if (eventType === "speech_error" && !isCountableSpeechFailure(code)) {
    return { failureCount, showKeypad: failureCount >= 2 };
  }

  if (isCountableSpeechFailure(code) || eventType === "unparsed") {
    const next = failureCount + 1;
    return { failureCount: next, showKeypad: next >= 2 };
  }

  return { failureCount, showKeypad: failureCount >= 2 };
}
