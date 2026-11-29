/* ============================================================================
 * Clerk Voice-Assisted Lot Entry & Add-vs-Edit Guardrail Tests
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

const { LOTS_STORAGE_KEY, getLot } = await import("../src/lib/store.js");
const { saveLot, undoLastLotChange } = await import("../src/lib/clerkStore.js");
const { buildStatusSentence } = await import("../src/lib/statusText.js");
const {
  INITIAL_VOICE_UI,
  STATUS_MESSAGE_TIMEOUT_MS,
  buildClerkDraft,
  createClearedVoiceUi,
  evaluateClerkVoiceTarget,
  hasActiveVoiceMessage,
  parseClerkLotUtterance,
  validateLotDraft
} = await import("../src/lib/clerkVoice.js");

const lotsFixture = JSON.parse(
  fs.readFileSync(path.resolve("public/lots.json"), "utf8")
);

test("new lot number starts Add mode (READY_ADD) and '5 backs of groundnut' parses 5 bags", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));

  const parsed = parseClerkLotUtterance("Lot 99, 5 backs of groundnut");
  assert.equal(parsed.lotNumber, "99");
  assert.equal(parsed.commodity, "groundnut");
  assert.equal(parsed.bags, 5);

  const target = evaluateClerkVoiceTarget(parsed, null, getLot);
  assert.equal(target.status, "READY_ADD");
  assert.equal(target.targetLotNumber, "99");
});

test("existing lot number in Add mode shows exists-card and changes nothing until Update is chosen", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  const snapshotBefore = localStorage.getItem(LOTS_STORAGE_KEY);

  const parsed = parseClerkLotUtterance("Lot 42 payment paid");
  const target = evaluateClerkVoiceTarget(parsed, null, getLot);

  assert.equal(target.status, "CONFIRM_UPDATE_EXISTING");
  assert.equal(target.existingLot.lotNumber, "42");
  assert.match(target.message, /Lot 42 already exists:/);
  assert.equal(localStorage.getItem(LOTS_STORAGE_KEY), snapshotBefore);

  // Choosing "different number" clears lotNumber
  const cleared = buildClerkDraft({ ...parsed, lotNumber: "" }, null);
  assert.equal(cleared.draft.lotNumber, "");
  assert.equal(localStorage.getItem(LOTS_STORAGE_KEY), snapshotBefore);
});

test("'lottery turmeric 5 bags' while editing Lot 5 prompts for confirmation and changes nothing", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  const snapshotBefore = localStorage.getItem(LOTS_STORAGE_KEY);
  const lot5 = getLot("5");

  const parsed = parseClerkLotUtterance("lottery turmeric 5 bags");
  assert.equal(parsed.lotNumber, null);
  assert.equal(parsed.commodity, "turmeric");
  assert.equal(parsed.bags, 5);

  const targetEval = evaluateClerkVoiceTarget(parsed, lot5, getLot);
  assert.equal(targetEval.status, "CONFIRM_APPLY_TO_OPEN");
  assert.match(targetEval.message, /Apply to Lot 5\?/);
  assert.equal(localStorage.getItem(LOTS_STORAGE_KEY), snapshotBefore);
});

test("sentence with a different lot number during editing asks 'Open Lot X instead?'", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  const snapshotBefore = localStorage.getItem(LOTS_STORAGE_KEY);
  const lot5 = getLot("5");

  const parsed = parseClerkLotUtterance("Lot 42 payment paid");
  const targetEval = evaluateClerkVoiceTarget(parsed, lot5, getLot);
  assert.equal(targetEval.status, "CONFIRM_OPEN_DIFFERENT");
  assert.match(targetEval.message, /You said Lot 42 but Lot 5 is open\. Open Lot 42 instead\?/);
  assert.equal(localStorage.getItem(LOTS_STORAGE_KEY), snapshotBefore);
});

test("commodity change triggers warning + requires second confirmation; read-back separates spoken & unchanged", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  const lot5 = getLot("5");

  const parsed = parseClerkLotUtterance("Lot 5 turmeric 5 bags");
  const result = buildClerkDraft(parsed, lot5);

  assert.equal(result.requiresSecondConfirm, true);
  assert.ok(result.warnings.some((w) => /Commodity change: maize to turmeric/.test(w)));
  assert.ok(result.warnings.some((w) => /Bag count change: 20 to 5/.test(w)));
  assert.match(result.spokenSummary, /You said:.*turmeric.*5 bags/);
  assert.match(result.unchangedSummary, /Unchanged:/);
  assert.deepEqual(result.updatedFields, ["commodity", "bags"]);
});

test("updating one field via voice leaves other fields unchanged and lists Unchanged separately", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  const beforeLot8 = getLot("8");

  const parsed = parseClerkLotUtterance("Lot 8 payment paid");
  const { draft, updatedFields, spokenSummary, unchangedSummary } = buildClerkDraft(parsed, beforeLot8);

  assert.deepEqual(updatedFields, ["paymentStatus"]);
  assert.match(spokenSummary, /You said: payment paid/);
  assert.match(unchangedSummary, /Unchanged:.*Lot 8.*turmeric.*15 bags/);
  assert.equal(draft.commodity, beforeLot8.commodity);
  assert.equal(Number(draft.bags), beforeLot8.bags);
  assert.equal(draft.weighmentStatus, beforeLot8.weighmentStatus);
});

test("validateLotDraft rejects invalid commodity, negative bags, and duplicate lot number at save", () => {
  const existingLots = lotsFixture;

  assert.equal(
    validateLotDraft({ lotNumber: "99", commodity: "cotton", bags: "10" }, { isNew: true, existingLots }).valid,
    false
  );
  assert.equal(
    validateLotDraft({ lotNumber: "99", commodity: "turmeric", bags: "-5" }, { isNew: true, existingLots }).valid,
    false
  );
  const dupLot = validateLotDraft(
    { lotNumber: "42", commodity: "turmeric", bags: "18" },
    { isNew: true, existingLots }
  );
  assert.equal(dupLot.valid, false);
  assert.match(dupLot.error, /Lot 42 already exists\. Use Edit instead\./);
});

test("voice save updates farmer lookup and undoLastLotChange restores previous values", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  const originalLot8 = getLot("8");

  const parsed = parseClerkLotUtterance("Lot 8 payment paid");
  const { draft } = buildClerkDraft(parsed, originalLot8);
  const check = validateLotDraft(draft, { isNew: false, existingLots: lotsFixture });
  assert.equal(check.valid, true);

  const saved = saveLot(check.normalizedLot);
  assert.ok(saved.lastUpdated);
  assert.equal(getLot("8").paymentStatus, "Paid");
  assert.match(buildStatusSentence(getLot("8"), "en-IN"), /payment is Paid/);

  undoLastLotChange();
  const restored = getLot("8");
  assert.equal(restored.paymentStatus, originalLot8.paymentStatus);
  assert.equal(restored.lastUpdated, originalLot8.lastUpdated);
});

test("voice UI state resets on save, clear/cancel, edit switch, undo, and new voice entry", () => {
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lotsFixture));
  const lot5 = getLot("5");
  const parsed = parseClerkLotUtterance("turmeric 5 bags");
  const draftResult = buildClerkDraft(parsed, lot5);

  const activeUi = {
    heardText: "turmeric 5 bags",
    feedbackType: "info",
    feedbackText: 'Heard: "turmeric 5 bags"',
    draft: { ...draftResult, spokenText: "turmeric 5 bags" },
    pendingPrompt: null,
    confirmDiscardOpen: false,
    confirmArmed: true,
    processing: false
  };

  assert.equal(hasActiveVoiceMessage(activeUi), true);
  assert.ok(activeUi.draft.warnings.length > 0);

  const cleared = createClearedVoiceUi();
  assert.deepEqual(cleared, INITIAL_VOICE_UI);
  assert.equal(cleared.heardText, "");
  assert.equal(cleared.feedbackText, "");
  assert.equal(cleared.draft, null);
  assert.equal(cleared.pendingPrompt, null);
  assert.equal(cleared.confirmDiscardOpen, false);
  assert.equal(cleared.confirmArmed, false);
  assert.equal(hasActiveVoiceMessage(cleared), false);

  assert.equal(STATUS_MESSAGE_TIMEOUT_MS, 4000);

  const clerkSource = fs.readFileSync(path.resolve("src/pages/Clerk.jsx"), "utf8");
  // Unified voiceUi state & resetVoiceUi helper
  assert.match(clerkSource, /const \[voiceUi, setVoiceUi\] = useState\(createClearedVoiceUi\)/);
  assert.match(clerkSource, /const resetVoiceUi = \(\) => \{\s*setVoiceUi\(createClearedVoiceUi\(\)\);\s*\};/);

  // Saved Lot N auto-clears after STATUS_MESSAGE_TIMEOUT_MS
  assert.match(clerkSource, /setTimeout\(\(\) => \{\s*setStatusMessage\(""\);\s*\}, STATUS_MESSAGE_TIMEOUT_MS\)/);

  // resetVoiceUi() called on save, edit switch, undo, clear/cancel, and new voice entry
  const saveBlock = clerkSource.slice(
    clerkSource.indexOf("const handleSaveLot ="),
    clerkSource.indexOf("const applyVoiceDraftToTarget =")
  );
  assert.match(saveBlock, /resetVoiceUi\(\);/);

  const editBlock = clerkSource.slice(
    clerkSource.indexOf("const handleEditLot ="),
    clerkSource.indexOf("const handleSaveLot =")
  );
  assert.match(editBlock, /resetVoiceUi\(\);/);
  assert.match(editBlock, /setStatusMessage\(""\);/);

  const undoBlock = clerkSource.slice(
    clerkSource.indexOf("const handleUndoLastChange ="),
    clerkSource.indexOf("const formatVoiceError =")
  );
  assert.match(undoBlock, /resetVoiceUi\(\);/);

  const listenBlock = clerkSource.slice(
    clerkSource.indexOf("const startClerkListening ="),
    clerkSource.indexOf("const handleSpeakLotDetails =")
  );
  assert.match(listenBlock, /\.\.\.createClearedVoiceUi\(\)/);
  assert.match(listenBlock, /setStatusMessage\(""\);/);

  // Example hint hidden when any voice message is active
  assert.match(clerkSource, /\{!hasActiveVoiceMessage\(voiceUi\) && \(\s*<p className="voice-example-line">/);
});
