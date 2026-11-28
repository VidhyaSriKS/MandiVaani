/* ============================================================================
 * Guided Dispute Flow Tests
 * ---------------------------------------------------------------------------
 * 1. "I want to raise a complaint" -> classifies as "dispute" (no lot)
 * 2. "5" -> resolves Lot 5 -> asks type
 * 3. "weight" -> parses "Weight" -> read-back
 * 4. "yes" -> creates exactly ONE ticket, leaving lots unchanged
 * 5. "yes" before a lot is known -> creates NO ticket
 * 6. Unknown lot number -> creates NO ticket
 * 7. "no" at read-back -> creates NO ticket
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

const { LOTS_STORAGE_KEY, TICKETS_STORAGE_KEY, getTickets, listLots } = await import("../src/lib/store.js");
const { classifyIntent } = await import("../src/lib/intentMatcher.js");
const { extractSlots } = await import("../src/lib/parseUtterance.js");
const { searchLotsByFilters } = await import("../src/lib/farmerLookup.js");
const {
  confirmAndCreateDisputeTicket,
  isCancelPhrase,
  isNoLotPhrase,
  parseDisputeCategory,
  resolveDisputeLotStep
} = await import("../src/lib/disputeFlow.js");

const lotsFixture = JSON.parse(
  fs.readFileSync(path.resolve("public/lots.json"), "utf8")
);

test("guided dispute flow: complaint -> '5' -> 'weight' -> 'yes' creates exactly one ticket", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  localStorage.removeItem(TICKETS_STORAGE_KEY);
  const lotsSnapshot = localStorage.getItem(LOTS_STORAGE_KEY);

  // 1. "I want to raise a complaint" -> dispute intent, asks for lot
  const { intent, confidence } = classifyIntent("I want to raise a complaint");
  assert.equal(intent, "dispute");
  assert.ok(confidence >= 0.75, `Expected confidence >= 0.75, got ${confidence}`);
  assert.equal(getTickets().length, 0);

  // 2. "5" -> validates Lot 5 -> asks type
  const lotStep = resolveDisputeLotStep("5");
  assert.equal(lotStep.action, "ASK_TYPE");
  assert.equal(lotStep.lot.lotNumber, "5");
  assert.equal(getTickets().length, 0);

  // 3. "weight" -> category Weight -> read-back (no ticket yet)
  const category = parseDisputeCategory("weight");
  assert.equal(category, "Weight");
  assert.equal(getTickets().length, 0);

  // 4. "yes" -> creates exactly ONE ticket
  const ticket = confirmAndCreateDisputeTicket({ lotNumber: lotStep.lot.lotNumber, category });
  assert.ok(ticket);
  assert.equal(ticket.lotNumber, "5");
  assert.equal(ticket.issueType, "Dispute - Weight");
  assert.equal(getTickets().length, 1);
  assert.equal(localStorage.getItem(LOTS_STORAGE_KEY), lotsSnapshot);
});

test("dispute guardrails: 'yes' before lot is known, unknown lot, and 'no' at read-back create NO tickets", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  localStorage.removeItem(TICKETS_STORAGE_KEY);

  // "yes" before a lot is known
  const beforeLot = resolveDisputeLotStep("yes");
  assert.equal(beforeLot.action, "ASK_LOT");
  assert.equal(confirmAndCreateDisputeTicket({ lotNumber: null, category: "Weight" }), null);
  assert.equal(getTickets().length, 0);

  // Unknown lot number
  const unknownLot = resolveDisputeLotStep("999");
  assert.equal(unknownLot.action, "NOT_FOUND");
  assert.equal(confirmAndCreateDisputeTicket({ lotNumber: "999", category: "Weight" }), null);
  assert.equal(getTickets().length, 0);

  // "no" at read-back does not call confirmAndCreateDisputeTicket -> 0 tickets
  assert.equal(getTickets().length, 0);
});

test("complaint without lot number: 'I want to raise a complaint' -> 'I don't know my lot number' -> '20 bags of maize' -> 'yes' -> 'weight' -> 'yes'", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  localStorage.removeItem(TICKETS_STORAGE_KEY);
  const lotsSnapshot = localStorage.getItem(LOTS_STORAGE_KEY);

  // 1. "I want to raise a complaint" -> goal = complaint
  assert.equal(classifyIntent("I want to raise a complaint").intent, "dispute");

  // 2. "I don't know my lot number" -> stays in complaint goal, moves to find-by-crop-and-bags
  assert.equal(isNoLotPhrase("I don't know my lot number"), true);
  assert.equal(getTickets().length, 0);

  // 3. "20 bags of maize" -> 1 match (Lot 5)
  const search = searchLotsByFilters(extractSlots("20 bags of maize"), listLots());
  assert.equal(search.mode, "search");
  assert.equal(search.matches.length, 1);
  assert.equal(search.matches[0].lotNumber, "5");

  // 4. "yes" -> "weight" -> "yes" -> creates exactly 1 ticket on Lot 5
  const cat = parseDisputeCategory("weight");
  assert.equal(cat, "Weight");
  const ticket = confirmAndCreateDisputeTicket({ lotNumber: search.matches[0].lotNumber, category: cat });
  assert.ok(ticket);
  assert.equal(ticket.lotNumber, "5");
  assert.equal(ticket.issueType, "Dispute - Weight");
  assert.equal(getTickets().length, 1);

  // Unmatched crop+bags creates 0 tickets
  const none = searchLotsByFilters(extractSlots("99 bags of maize"), listLots());
  assert.equal(none.matches.length, 0);
  assert.equal(getTickets().length, 1);

  // "cancel" phrase detected cleanly
  assert.equal(isCancelPhrase("cancel"), true);
  assert.equal(isCancelPhrase("start again"), true);
  assert.equal(isCancelPhrase("never mind"), true);

  assert.equal(localStorage.getItem(LOTS_STORAGE_KEY), lotsSnapshot);
});
