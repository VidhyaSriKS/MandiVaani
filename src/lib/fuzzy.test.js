/* ============================================================================
 * Normalisation, Fuzzy Matching, and Slot Extraction Tests
 * ============================================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import { normalizeText, unifyUnicode } from "./normalize.js";
import { fuzzyMatchWord, levenshtein } from "./fuzzy.js";
import { extractSlots, parseUtterance } from "./parseUtterance.js";

test("unifyUnicode converts Tamil and Devanagari digits and lowercases ASCII", () => {
  assert.equal(unifyUnicode("Lot ௪௨"), "lot 42");
  assert.equal(unifyUnicode("लॉट ४२"), "लॉट 42");
});

test("normalizeText strips punctuation and maps native-script loanwords", () => {
  assert.equal(normalizeText("லாட் 42, பேமெண்ட்!"), "lot 42 payment");
  assert.equal(normalizeText("लॉट 17, वेटमेंट स्लिप।"), "lot 17 weighment slip");
});

test("levenshtein and fuzzyMatchWord handle misspellings cleanly", () => {
  assert.equal(levenshtein("manjal", "manjhal"), 1);
  const hit1 = fuzzyMatchWord("manjhal", ["manjal", "haldi", "turmeric"]);
  assert.equal(hit1.match, "manjal");

  const hit2 = fuzzyMatchWord("turmric", ["turmeric", "groundnut", "maize"]);
  assert.equal(hit2.match, "turmeric");

  // Short words (<=3) require exact match so we don't false-match
  assert.equal(fuzzyMatchWord("pay", ["pan", "pad"]), null);
});

test("fuzzy commodity mapping: manjal, manjhal, haldi, turmeric -> turmeric; peanut -> groundnut", () => {
  for (const phrase of [
    "lot 42 manjal",
    "lot 42 manjhal",
    "lot 42 haldi",
    "lot 42 turmeric",
    "lot 42 turmric"
  ]) {
    assert.equal(parseUtterance(phrase).commodity, "turmeric", phrase);
  }

  for (const phrase of ["lot 17 peanut", "lot 17 groudnut", "lot 17 kadalai"]) {
    assert.equal(parseUtterance(phrase).commodity, "groundnut", phrase);
  }
});

test("lotNumber is extracted ONLY after lot prefix, never from arbitrary numbers", () => {
  const res = parseUtterance("18 bags turmeric payment status");
  assert.equal(res.lotNumber, null);
  assert.equal(res.bags, 18);
  assert.equal(res.commodity, "turmeric");
});

test("extractSlots extracts statusWord and dateWord from config", () => {
  const slots = extractSlots("lot 42 turmeric payment pending tomorrow");
  assert.equal(slots.lotNumber, "42");
  assert.equal(slots.commodity, "turmeric");
  assert.equal(slots.statusWord, "pending");
  assert.equal(slots.dateWord, "tomorrow");
});
