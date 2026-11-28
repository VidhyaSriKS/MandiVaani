/* ============================================================================
 * Store & Farmer-Lookup Integration Test
 * Verifies editing Lot 8's payment to Paid updates the existing row in place
 * (no duplicate row) and immediately reflects in the farmer page's lookup.
 * ============================================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// Minimal browser globals for store.js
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

const { LOTS_STORAGE_KEY, createTicket, getLot, getTickets, listLots } = await import("./store.js");
const { resolveTicket, saveLot } = await import("./clerkStore.js");
const { buildStatusSentence } = await import("./statusText.js");

const lotsFixture = JSON.parse(
  fs.readFileSync(path.resolve("public/lots.json"), "utf8")
);

test("editing Lot 8 payment to Paid updates existing row without duplicating and updates farmer lookup", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  const initialCount = listLots().length;

  const lot8 = getLot("8");
  assert.ok(lot8, "Lot 8 should exist in sample data");
  assert.equal(lot8.paymentStatus, "Pending");

  const saved = saveLot({
    ...lot8,
    paymentStatus: "Paid"
  });

  assert.equal(saved.lotNumber, "8");
  assert.equal(saved.paymentStatus, "Paid");
  assert.ok(saved.lastUpdated, "lastUpdated timestamp should be set");

  const allLots = listLots();
  assert.equal(allLots.length, initialCount, "No duplicate row should be created");
  const lot8Rows = allLots.filter((l) => String(l.lotNumber) === "8");
  assert.equal(lot8Rows.length, 1, "Exactly one row for Lot 8 should exist");
  assert.equal(lot8Rows[0].paymentStatus, "Paid");

  // Farmer page lookup & status sentence generation
  const farmerLot = getLot("8");
  assert.equal(farmerLot.paymentStatus, "Paid");
  const enSentence = buildStatusSentence(farmerLot, "en-IN");
  assert.match(enSentence, /payment is Paid/);
  const taSentence = buildStatusSentence(farmerLot, "ta-IN");
  assert.match(taSentence, /வழங்கப்பட்டது/);
});

test("resolving a Details Mismatch ticket does not modify the lot record automatically", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  const lotsSnapshot = localStorage.getItem(LOTS_STORAGE_KEY);

  const ticket = createTicket({
    lotNumber: "42",
    commodity: "turmeric",
    issueType: "Details Mismatch",
    isDispute: true,
    farmerSaid: "groundnut",
    recordedDetails: "18 bags turmeric"
  });

  resolveTicket(ticket.id, "Verified with weighbridge slip");
  const resolved = getTickets().find((t) => t.id === ticket.id);
  assert.equal(resolved.status, "Resolved");
  assert.equal(
    localStorage.getItem(LOTS_STORAGE_KEY),
    lotsSnapshot,
    "Resolving a mismatch ticket must not alter lots"
  );
});
