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

const { LOTS_STORAGE_KEY, TICKETS_STORAGE_KEY, createTicket, getLot, getTickets, getTicketsForLot, listLots } = await import("./store.js");
const { filterTickets, reopenTicket, resolveTicket, saveLot } = await import("./clerkStore.js");
const { buildTicketUpdateText, buildStatusSentence } = await import("./statusText.js");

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

test("ticket lifecycle: create on Lot 5, resolve with reply, verify farmer lookup, then reopen", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  localStorage.removeItem(TICKETS_STORAGE_KEY);

  const created = createTicket({
    lotNumber: "5",
    commodity: "maize",
    issueType: "Dispute - Weight",
    isDispute: true
  });
  assert.equal(created.status, "Open");
  assert.equal(getTickets().filter((t) => t.status === "Open").length, 1);

  resolveTicket(created.id, "Re-weighed at bay 2");
  const afterResolve = getTickets();
  assert.equal(afterResolve.length, 1);
  assert.equal(afterResolve[0].status, "Resolved");
  assert.equal(afterResolve[0].clerkReply, "Re-weighed at bay 2");
  assert.ok(afterResolve[0].resolvedAt, "resolvedAt timestamp should be saved");
  assert.equal(afterResolve.filter((t) => t.status === "Open").length, 0);

  // Next farmer lookup for Lot 5 includes clerk reply and resolved status
  const lot5Tickets = getTicketsForLot("5");
  const updateText = buildTicketUpdateText(lot5Tickets, "en-IN");
  assert.match(updateText, /Resolved/);
  assert.match(updateText, /Re-weighed at bay 2/);

  // Reopen sets status back to Open
  reopenTicket(created.id);
  const afterReopen = getTickets();
  assert.equal(afterReopen[0].status, "Open");
  assert.equal(afterReopen.filter((t) => t.status === "Open").length, 1);
});

test("filterTickets filters All, Open, and Resolved and stays consistent across Resolve/Reopen", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  localStorage.removeItem(TICKETS_STORAGE_KEY);

  const t1 = createTicket({ lotNumber: "5", commodity: "maize", issueType: "Dispute - Weight", isDispute: true });
  const t2 = createTicket({ lotNumber: "8", commodity: "turmeric", issueType: "Dispute - Payment", isDispute: true });
  resolveTicket(t1.id, "Checked");

  const all = getTickets();
  assert.equal(filterTickets(all, "All").length, 2);
  assert.equal(filterTickets(all, "Open").length, 1);
  assert.equal(filterTickets(all, "Open")[0].id, t2.id);
  assert.equal(filterTickets(all, "Resolved").length, 1);
  assert.equal(filterTickets(all, "Resolved")[0].id, t1.id);

  // Reopen t1 while filtering: Open becomes 2, Resolved becomes 0
  reopenTicket(t1.id);
  const afterReopen = getTickets();
  assert.equal(filterTickets(afterReopen, "Open").length, 2);
  assert.equal(filterTickets(afterReopen, "Resolved").length, 0);
});
