/* ============================================================================
 * Farmer Data-Integrity Tests
 * ---------------------------------------------------------------------------
 * (a) Saying "lot 42 turmeric" when Lot 42 is groundnut leaves the lot
 *     unchanged and triggers the mismatch result.
 * (b) An unknown lot number creates nothing in localStorage.
 * (c) Static check: fails if any farmer-page module imports saveLot,
 *     deleteLot, or resetData (or imports clerkStore).
 * (d) After the whole farmer flow (lookup, mismatch, mismatch ticket,
 *     dispute ticket, unknown lot), lots data in localStorage is identical.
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

const { LOTS_STORAGE_KEY, TICKETS_STORAGE_KEY, createTicket, getLot, getTickets, listLots } =
  await import("./store.js");
const { parseUtterance } = await import("./parseUtterance.js");
const { evaluateFarmerQuery } = await import("./farmerLookup.js");

const lotsFixture = JSON.parse(
  fs.readFileSync(path.resolve("public/lots.json"), "utf8")
);

function seedGroundnutLot42() {
  const customLots = lotsFixture.map((l) =>
    String(l.lotNumber) === "42"
      ? { ...l, commodity: "groundnut", bags: 18 }
      : l
  );
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(customLots));
  localStorage.removeItem(TICKETS_STORAGE_KEY);
}

test("(a) saying 'lot 42 turmeric' when Lot 42 is groundnut leaves Lot 42 unchanged and triggers mismatch", () => {
  seedGroundnutLot42();
  const before = localStorage.getItem(LOTS_STORAGE_KEY);

  const extracted = parseUtterance("lot 42 turmeric");
  const lot = getLot(extracted.lotNumber);
  const result = evaluateFarmerQuery(extracted, lot);

  assert.equal(result.status, "MISMATCH");
  assert.equal(result.commodityMismatch, true);
  assert.equal(result.farmerSaid.commodity, "turmeric");
  assert.equal(result.recorded.commodity, "groundnut");
  assert.equal(localStorage.getItem(LOTS_STORAGE_KEY), before);
  assert.equal(getLot("42").commodity, "groundnut");
});

test("(b) unknown lot number creates nothing in localStorage (no lot and no ticket)", () => {
  seedGroundnutLot42();
  const lotsBefore = localStorage.getItem(LOTS_STORAGE_KEY);

  const extracted = parseUtterance("lot 999");
  const lot = getLot(extracted.lotNumber);
  const result = evaluateFarmerQuery(extracted, lot);

  assert.equal(result.status, "NOT_FOUND");
  assert.equal(localStorage.getItem(LOTS_STORAGE_KEY), lotsBefore);
  assert.equal(getLot("999"), null);
  assert.equal(getTickets().length, 0);
});

test("(c) static check: no farmer-page module imports saveLot, deleteLot, resetData, or clerkStore", () => {
  const farmerFiles = [
    "src/pages/Farmer.jsx",
    "src/components/ConfirmCard.jsx",
    "src/components/StatusCard.jsx",
    "src/components/Keypad.jsx",
    "src/components/MicButton.jsx",
    "src/components/LanguagePill.jsx",
    "src/lib/store.js",
    "src/lib/farmerLookup.js"
  ];

  const forbidden = /\b(saveLot|deleteLot|resetData|clerkStore|clerkVoice)\b/;

  for (const relPath of farmerFiles) {
    const src = fs.readFileSync(path.resolve(relPath), "utf8");
    // Strip block/line comments before checking imports/identifiers
    const codeOnly = src
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    assert.equal(
      forbidden.test(codeOnly),
      false,
      `${relPath} must not reference saveLot, deleteLot, resetData, or clerkStore`
    );
  }
});

test("(d) after full farmer flow including mismatch & dispute tickets, lots data in localStorage is identical", () => {
  seedGroundnutLot42();
  const lotsSnapshot = localStorage.getItem(LOTS_STORAGE_KEY);

  // 1. Normal lookup (Lot 8)
  const q1 = parseUtterance("lot 8 payment status");
  const r1 = evaluateFarmerQuery(q1, getLot(q1.lotNumber));
  assert.equal(r1.status, "FOUND");

  // 2. Mismatch cross-check + confirmed Details Mismatch ticket (Lot 42)
  const q2 = parseUtterance("lot 42 turmeric");
  const r2 = evaluateFarmerQuery(q2, getLot(q2.lotNumber));
  assert.equal(r2.status, "MISMATCH");
  createTicket({
    lotNumber: "42",
    commodity: r2.recorded.commodity,
    issueType: "Details Mismatch",
    isDispute: true,
    farmerSaid: "turmeric",
    recordedDetails: `${r2.recorded.bags} bags ${r2.recorded.commodity}`
  });

  // 3. Dispute ticket after confirmation (Lot 5)
  const q3 = parseUtterance("lot 5 weight wrong");
  const r3 = evaluateFarmerQuery(q3, getLot(q3.lotNumber));
  assert.equal(r3.status, "DISPUTE");
  createTicket({
    lotNumber: "5",
    commodity: r3.lot.commodity,
    issueType: "Dispute - Weight",
    isDispute: true
  });

  // 4. Unknown lot
  const q4 = parseUtterance("lot 999");
  const r4 = evaluateFarmerQuery(q4, getLot(q4.lotNumber));
  assert.equal(r4.status, "NOT_FOUND");

  assert.equal(getTickets().length, 2);
  assert.equal(
    localStorage.getItem(LOTS_STORAGE_KEY),
    lotsSnapshot,
    "Farmer flow must leave mandivaani_lots (including lastUpdated and clerkNote) identical"
  );
  assert.equal(listLots().length, lotsFixture.length);
  const lot42After = getLot("42");
  const lot42Before = lotsFixture.find((l) => String(l.lotNumber) === "42");
  assert.equal(lot42After.lastUpdated, lot42Before.lastUpdated);
  assert.equal(lot42After.clerkNote, lot42Before.clerkNote);
});

test("synonyms for groundnut, turmeric, and maize map canonically without false mismatch", () => {
  const groundnutSynonyms = ["peanut", "groundnut", "kadalai", "நிலக்கடலை", "मूंगफली"];
  for (const word of groundnutSynonyms) {
    const res = parseUtterance(`lot 23 ${word}`);
    assert.equal(res.commodity, "groundnut", `Expected ${word} -> groundnut`);
    const evalRes = evaluateFarmerQuery(res, {
      lotNumber: "23",
      commodity: "groundnut",
      bags: 12,
      weighmentStatus: "Done",
      paymentStatus: "Pending"
    });
    assert.equal(evalRes.status, "FOUND", `Expected no false mismatch for ${word}`);
  }

  const turmericSynonyms = ["turmeric", "manjal", "haldi", "மஞ்சள்", "हल्दी"];
  for (const word of turmericSynonyms) {
    const res = parseUtterance(`lot 42 ${word}`);
    assert.equal(res.commodity, "turmeric", `Expected ${word} -> turmeric`);
    const evalRes = evaluateFarmerQuery(res, {
      lotNumber: "42",
      commodity: "turmeric",
      bags: 18,
      weighmentStatus: "Done",
      paymentStatus: "Pending"
    });
    assert.equal(evalRes.status, "FOUND", `Expected no false mismatch for ${word}`);
  }

  const maizeSynonyms = ["maize", "corn", "makka", "சோளம்", "மக்காச்சோளம்", "मक्का"];
  for (const word of maizeSynonyms) {
    const res = parseUtterance(`lot 5 ${word}`);
    assert.equal(res.commodity, "maize", `Expected ${word} -> maize`);
    const evalRes = evaluateFarmerQuery(res, {
      lotNumber: "5",
      commodity: "maize",
      bags: 20,
      weighmentStatus: "Done",
      paymentStatus: "Pending"
    });
    assert.equal(evalRes.status, "FOUND", `Expected no false mismatch for ${word}`);
  }
});

test("(e) static check: farmer page links to /clerk in header & footer, hides PIN, and imports no clerk writes", () => {
  const farmerSrc = fs.readFileSync(path.resolve("src/pages/Farmer.jsx"), "utf8");

  // Both header and footer contain /clerk links
  const clerkMatches = farmerSrc.match(/to="\/clerk"/g) || [];
  assert.equal(clerkMatches.length, 2, "Expected /clerk link in both header and footer");
  assert.match(farmerSrc, /topbar-controls[\s\S]*to="\/clerk"[\s\S]*t\("staffShort"\)/);
  assert.match(farmerSrc, /farmer-footer[\s\S]*to="\/clerk"[\s\S]*t\("staffLogin"\)/);

  // Never display clerk PIN on farmer page
  assert.equal(/\b(DEMO_PIN|1234)\b/.test(farmerSrc), false);

  // No clerk write functions imported by farmer modules
  const farmerFiles = [
    "src/pages/Farmer.jsx",
    "src/components/ConfirmCard.jsx",
    "src/components/StatusCard.jsx",
    "src/components/Keypad.jsx",
    "src/components/MicButton.jsx",
    "src/components/LanguagePill.jsx",
    "src/lib/store.js",
    "src/lib/farmerLookup.js"
  ];
  const clerkWrites = /\b(saveLot|deleteLot|resetData|resolveTicket|reopenTicket|undoLastLotChange|clerkStore|clerkVoice)\b/;
  for (const relPath of farmerFiles) {
    const src = fs.readFileSync(path.resolve(relPath), "utf8");
    const codeOnly = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    assert.equal(
      clerkWrites.test(codeOnly),
      false,
      `${relPath} must remain read-only and never import clerk write helpers`
    );
  }
});
