/* ============================================================================
 * Regression Test for Commodity/Attribute Lot Search Bug
 * ---------------------------------------------------------------------------
 * Verifies that queries without a lot number (e.g. "I want to know which lot
 * has turmeric in it") search stored lots read-only by commodity/bags/status
 * instead of failing with "didn't catch that".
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

const { LOTS_STORAGE_KEY, listLots } = await import("../src/lib/store.js");
const { parseUtterance, extractSlots } = await import("../src/lib/parseUtterance.js");
const { searchLotsByFilters } = await import("../src/lib/farmerLookup.js");

const lotsFixture = JSON.parse(
  fs.readFileSync(path.resolve("public/lots.json"), "utf8")
);

test("commodity and attribute lot search queries match expected lots and counts", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  const allLots = listLots();

  // 1. "I want to know which lot has turmeric in it" -> 4 turmeric lots (8, 15, 42, 104)
  const s1 = extractSlots("I want to know which lot has turmeric in it");
  assert.equal(s1.lotNumber, null);
  assert.equal(s1.commodity, "turmeric");
  const r1 = searchLotsByFilters(s1, allLots);
  assert.equal(r1.mode, "search");
  assert.equal(r1.matches.length, 4);

  // 2. "which lot has turmeric" -> 4 turmeric lots
  const s2 = extractSlots("which lot has turmeric");
  assert.equal(s2.commodity, "turmeric");
  const r2 = searchLotsByFilters(s2, allLots);
  assert.equal(r2.mode, "search");
  assert.equal(r2.matches.length, 4);

  // 3. "which slot has turmeric" -> 4 turmeric lots
  const s3 = extractSlots("which slot has turmeric");
  assert.equal(s3.commodity, "turmeric");
  const r3 = searchLotsByFilters(s3, allLots);
  assert.equal(r3.mode, "search");
  assert.equal(r3.matches.length, 4);

  // 4. "which lot has 15 bags of turmeric" -> 1 match (Lot 8)
  const s4 = extractSlots("which lot has 15 bags of turmeric");
  assert.equal(s4.commodity, "turmeric");
  assert.equal(s4.bags, 15);
  const r4 = searchLotsByFilters(s4, allLots);
  assert.equal(r4.mode, "search");
  assert.equal(r4.matches.length, 1);
  assert.equal(r4.matches[0].lotNumber, "8");

  // 5. "lot 8 payment status" -> direct lookup for Lot 8
  const p5 = parseUtterance("lot 8 payment status");
  assert.equal(p5.lotNumber, "8");

  // 6. "how many groundnut lots" -> count = 3 (lots 23, 31, 83)
  const s6 = extractSlots("how many groundnut lots");
  assert.equal(s6.commodity, "groundnut");
  const r6 = searchLotsByFilters(s6, allLots);
  assert.equal(r6.matches.length, 3);
});
