/* ============================================================================
 * Speech Failure Counter Tests
 * ============================================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import {
  isCountableSpeechFailure,
  nextFailureState
} from "../src/lib/speechFailure.js";

test("interrupted, canceled, and aborted errors leave failure counter at 0", () => {
  for (const code of ["interrupted", "canceled", "aborted"]) {
    assert.equal(isCountableSpeechFailure(code), false);
    const state = nextFailureState({
      failureCount: 0,
      eventType: "speech_error",
      code
    });
    assert.equal(state.failureCount, 0);
    assert.equal(state.showKeypad, false);
  }
});

test("two real no-speech results in a row show the keypad", () => {
  const first = nextFailureState({
    failureCount: 0,
    eventType: "speech_error",
    code: "no-speech"
  });
  assert.equal(first.failureCount, 1);
  assert.equal(first.showKeypad, false);

  const second = nextFailureState({
    failureCount: first.failureCount,
    eventType: "speech_error",
    code: "no-speech"
  });
  assert.equal(second.failureCount, 2);
  assert.equal(second.showKeypad, true);
});

test("one failure followed by an understood sentence resets the counter", () => {
  const first = nextFailureState({
    failureCount: 0,
    eventType: "speech_error",
    code: "low-confidence"
  });
  assert.equal(first.failureCount, 1);

  const afterUnderstood = nextFailureState({
    failureCount: first.failureCount,
    eventType: "transcript",
    understood: true
  });
  assert.equal(afterUnderstood.failureCount, 0);
  assert.equal(afterUnderstood.showKeypad, false);
});
