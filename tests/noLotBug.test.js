/* ============================================================================
 * Regression Tests: "no_lot_number" Intent & Negation Handling
 * ---------------------------------------------------------------------------
 * Verifies:
 * 1. "I don't know lot number", "I forgot my lot number", "no lot number"
 *    classify as "no_lot_number" and produce NO search filters.
 * 2. Negation words alone never create a filter; "not done" / "not received"
 *    map to Pending status.
 * 3. Search rules for "which lot has turmeric" (>3 matches), "18 bags of
 *    turmeric" (1 match: Lot 42), "weighment not done for my maize", and
 *    "payment not received lot 8".
 * 4. Lots in localStorage remain byte-for-byte unchanged afterwards.
 * ============================================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const storageMap = new Map();
globalThis.localStorage = {
  getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
  setItem: (k, v) => storageMap.set(k, String(v)),
  removeItem: (k) => storageMap.delete(k)
};
globalThis.window = {
  dispatchEvent: () => {}
};
globalThis.CustomEvent = class CustomEvent {
  constructor(name) {
    this.type = name;
  }
};

const { LOTS_STORAGE_KEY, getLot, listLots } = await import("../src/lib/store.js");
const { extractSlots } = await import("../src/lib/parseUtterance.js");
const { searchLotsByFilters } = await import("../src/lib/farmerLookup.js");
const { classifyIntent } = await import("../src/lib/intentMatcher.js");

const lotsFixture = JSON.parse(
  fs.readFileSync(path.resolve("public/lots.json"), "utf8")
);

test("no_lot_number sentences classify as no_lot_number and trigger no search", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  const snapshot = localStorage.getItem(LOTS_STORAGE_KEY);
  const allLots = listLots();

  for (const phrase of [
    "I don't know lot number",
    "I forgot my lot number",
    "no lot number",
    "lot number theriyathu"
  ]) {
    const { intent, confidence } = classifyIntent(phrase);
    assert.equal(intent, "no_lot_number", `Expected no_lot_number for "${phrase}"`);
    assert.ok(confidence >= 0.75, `Expected confidence >= 0.75 for "${phrase}", got ${confidence}`);

    const slots = extractSlots(phrase);
    assert.equal(slots.lotNumber, null);
    const search = searchLotsByFilters(slots, allLots);
    assert.equal(search.mode, "none", `Expected no search filters for "${phrase}"`);
  }

  assert.equal(localStorage.getItem(LOTS_STORAGE_KEY), snapshot);
});

test("negation words alone never create a filter; 'not done' and 'not received' map to Pending", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  const snapshot = localStorage.getItem(LOTS_STORAGE_KEY);
  const allLots = listLots();

  for (const neg of ["don't", "do not", "not", "no", "without", "forgot"]) {
    const slots = extractSlots(neg);
    const search = searchLotsByFilters(slots, allLots);
    assert.equal(search.mode, "none", `Negation "${neg}" must not create any filter`);
  }

  // "weighment not done for my maize" -> commodity = maize, weighmentStatus = Pending (Lot 64)
  const maizeSlots = extractSlots("weighment not done for my maize");
  assert.equal(maizeSlots.commodity, "maize");
  assert.equal(maizeSlots.statusWord, "pending");
  const maizeSearch = searchLotsByFilters(maizeSlots, allLots);
  assert.equal(maizeSearch.mode, "search");
  assert.equal(maizeSearch.filters.weighmentStatus, "Pending");
  assert.equal(maizeSearch.matches.length, 1);
  assert.equal(maizeSearch.matches[0].lotNumber, "64");

  // "payment not received lot 8" -> lotNumber = "8", issueType = payment_status, statusWord = pending
  const lot8Slots = extractSlots("payment not received lot 8");
  assert.equal(lot8Slots.lotNumber, "8");
  assert.equal(lot8Slots.issueType, "payment_status");
  assert.equal(lot8Slots.statusWord, "pending");
  assert.equal(getLot("8").paymentStatus, "Pending");

  // "which lot has turmeric" -> 4 matches (> 3)
  const turmericSlots = extractSlots("which lot has turmeric");
  const turmericSearch = searchLotsByFilters(turmericSlots, allLots);
  assert.equal(turmericSearch.mode, "search");
  assert.equal(turmericSearch.matches.length, 4);

  // "18 bags of turmeric" -> 1 match (Lot 42)
  const bagsSlots = extractSlots("18 bags of turmeric");
  const bagsSearch = searchLotsByFilters(bagsSlots, allLots);
  assert.equal(bagsSearch.mode, "search");
  assert.equal(bagsSearch.matches.length, 1);
  assert.equal(bagsSearch.matches[0].lotNumber, "42");

  assert.equal(localStorage.getItem(LOTS_STORAGE_KEY), snapshot);
});
