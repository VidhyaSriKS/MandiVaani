/* ============================================================================
 * Status Text & Relative Date Tests (Mocked Clock)
 * ============================================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  buildStatusSentence,
  formatExpectedDate,
  formatHumanDate
} from "./statusText.js";

const SAMPLE_LOT = {
  lotNumber: "42",
  commodity: "turmeric",
  bags: 18,
  weighmentStatus: "Done",
  paymentStatus: "Pending",
  expectedPaymentDate: "2026-11-28",
  clerkNote: ""
};

const lotsFixture = JSON.parse(
  fs.readFileSync(path.resolve("public/lots.json"), "utf8")
);

test("formatHumanDate formats ISO dates as '<day> <Month>' in en, ta, hi", () => {
  assert.equal(formatHumanDate("2026-11-28", "en-IN"), "28 November");
  assert.equal(formatHumanDate("2026-11-28", "ta-IN"), "28 நவம்பர்");
  assert.equal(formatHumanDate("2026-11-28", "hi-IN"), "28 नवंबर");
});

test("formatExpectedDate handles today, tomorrow, yesterday, future, past, and empty date", () => {
  // 1. today
  assert.equal(formatExpectedDate("2026-11-28", new Date(2026, 10, 28, 10, 0), "en-IN"), "today");
  assert.equal(formatExpectedDate("2026-11-28", new Date(2026, 10, 28, 10, 0), "ta-IN"), "இன்று");
  assert.equal(formatExpectedDate("2026-11-28", new Date(2026, 10, 28, 10, 0), "hi-IN"), "आज");

  // 2. tomorrow
  assert.equal(formatExpectedDate("2026-11-28", new Date(2026, 10, 27, 10, 0), "en-IN"), "tomorrow");
  assert.equal(formatExpectedDate("2026-11-28", new Date(2026, 10, 27, 10, 0), "ta-IN"), "நாளை");
  assert.equal(formatExpectedDate("2026-11-28", new Date(2026, 10, 27, 10, 0), "hi-IN"), "कल");

  // 3. yesterday
  assert.equal(formatExpectedDate("2026-11-28", new Date(2026, 10, 29, 10, 0), "en-IN"), "yesterday");
  assert.equal(formatExpectedDate("2026-11-28", new Date(2026, 10, 29, 10, 0), "ta-IN"), "நேற்று");

  // 4. future date (> 1 day away)
  assert.equal(formatExpectedDate("2026-11-28", new Date(2026, 10, 25, 10, 0), "en-IN"), "28 November");

  // 5. past date (> 1 day ago) with payment pending
  assert.equal(
    formatExpectedDate("2026-11-28", new Date(2026, 10, 30, 10, 0), "en-IN"),
    "was expected on 28 November"
  );

  // 6. empty date
  assert.equal(formatExpectedDate("", new Date(2026, 10, 28, 10, 0), "en-IN"), "");
});

test("buildStatusSentence reflects mocked clock in en, ta, hi without ISO dates", () => {
  const today = new Date(2026, 10, 28, 10, 0);
  assert.match(buildStatusSentence(SAMPLE_LOT, "en-IN", today), /expected payment today/);

  const tomorrow = new Date(2026, 10, 27, 10, 0);
  assert.match(buildStatusSentence(SAMPLE_LOT, "en-IN", tomorrow), /expected payment tomorrow/);

  const past = new Date(2026, 10, 30, 10, 0);
  const enPast = buildStatusSentence(SAMPLE_LOT, "en-IN", past);
  assert.match(enPast, /was expected on 28 November/);
  assert.doesNotMatch(enPast, /2026-11-28/);
});

test("no lot reply in public/lots.json contains two relative-date words or a hyphenated ISO date", () => {
  const relativeRegex = /\b(today|tomorrow|yesterday)\b|இன்று|நாளை|நேற்று|आज|कल/gi;
  const isoRegex = /\b\d{4}-\d{2}-\d{2}\b/;
  const now = new Date(2026, 10, 28, 10, 0);

  for (const lot of lotsFixture) {
    for (const lang of ["en-IN", "ta-IN", "hi-IN"]) {
      const reply = buildStatusSentence(lot, lang, now);
      const matches = reply.match(relativeRegex) || [];
      assert.ok(
        matches.length <= 1,
        `Lot ${lot.lotNumber} (${lang}) has multiple relative-date words: "${reply}"`
      );
      assert.equal(
        isoRegex.test(reply),
        false,
        `Lot ${lot.lotNumber} (${lang}) must not contain hyphenated ISO date: "${reply}"`
      );
    }
  }
});

test("clerkNote is excluded from main status sentence with and without a note", () => {
  const now = new Date(2026, 10, 27, 10, 0);
  const withNote = { ...SAMPLE_LOT, clerkNote: "at bay 1" };
  const withoutNote = { ...SAMPLE_LOT, clerkNote: "" };

  for (const lang of ["en-IN", "ta-IN", "hi-IN"]) {
    const s1 = buildStatusSentence(withNote, lang, now);
    const s2 = buildStatusSentence(withoutNote, lang, now);
    assert.doesNotMatch(s1, /at bay 1/);
    assert.equal(s1, s2, `Main sentence for ${lang} should be identical with or without clerkNote`);
  }
});
