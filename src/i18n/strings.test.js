/* ============================================================================
 * i18n Key-Parity Test
 * ---------------------------------------------------------------------------
 * Ensures every key in strings.js exists in ALL three languages (ta, hi, en).
 * If a translator adds an English key but forgets Tamil, this test fails.
 * ============================================================================ */

import test from "node:test";
import assert from "node:assert/strict";

// Dynamic import because strings.js uses ESM export default
const { default: strings } = await import("./strings.js");

const LANGUAGES = ["ta", "hi", "en"];

test("every i18n key exists in all three languages (ta, hi, en)", () => {
  const allKeys = Object.keys(strings);
  assert.ok(allKeys.length > 0, "strings.js should have at least one key");

  const missing = [];

  for (const key of allKeys) {
    for (const lang of LANGUAGES) {
      const val = strings[key][lang];
      if (val === undefined || val === null) {
        missing.push(`Key "${key}" missing for lang "${lang}"`);
      }
    }
  }

  if (missing.length > 0) {
    assert.fail(
      `Missing i18n translations:\n  ${missing.join("\n  ")}`
    );
  }
});

test("example chips have exactly 4 entries per language", () => {
  for (const lang of LANGUAGES) {
    const chips = strings.exampleChips[lang];
    assert.ok(Array.isArray(chips), `exampleChips.${lang} should be an array`);
    assert.equal(chips.length, 4, `exampleChips.${lang} should have 4 entries`);
  }
});

test("no string value is an empty string (would be a silent bug)", () => {
  const empties = [];
  for (const [key, entry] of Object.entries(strings)) {
    for (const lang of LANGUAGES) {
      const val = entry[lang];
      // Arrays are allowed (exampleChips)
      if (typeof val === "string" && val.trim() === "") {
        empties.push(`"${key}".${lang} is empty`);
      }
    }
  }
  if (empties.length > 0) {
    assert.fail(`Empty i18n strings found:\n  ${empties.join("\n  ")}`);
  }
});

test("ta and hi strings contain no leftover Latin-script words (except MandiVaani and placeholders)", () => {
  const findings = [];
  for (const [key, entry] of Object.entries(strings)) {
    for (const lang of ["ta", "hi"]) {
      const val = entry[lang];
      const items = Array.isArray(val) ? val : [val];
      for (const item of items) {
        if (typeof item !== "string") continue;
        const cleaned = item
          .replace(/\{[a-zA-Z0-9_]+\}/g, "")
          .replace(/MandiVaani/g, "");
        const match = cleaned.match(/[A-Za-z]+/g);
        if (match) {
          findings.push(`${key}.${lang}: ${match.join(", ")}`);
        }
      }
    }
  }
  if (findings.length > 0) {
    assert.fail(`Leftover Latin words found in ta/hi:\n  ${findings.join("\n  ")}`);
  }
});
