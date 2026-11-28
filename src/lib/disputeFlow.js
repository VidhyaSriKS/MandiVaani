/* ============================================================================
 * Guided Dispute Flow Helpers (Read-Only on Lots)
 * ---------------------------------------------------------------------------
 * Enforces: lot number -> lot exists check -> dispute type -> read-back
 * confirmation -> create ticket ONLY after Yes confirmation.
 * ============================================================================ */

import { WORDS_CONFIG } from "../config/words.js";
import { classifyIntent } from "./intentMatcher.js";
import { unifyUnicode } from "./normalize.js";
import { parseUtterance, wordsToNumber } from "./parseUtterance.js";
import { createTicket, getLot } from "./store.js";

export function isNoLotPhrase(text) {
  const lower = unifyUnicode(text);
  if ((WORDS_CONFIG.noLotPhrases || []).some((p) => lower.includes(p.toLowerCase()))) {
    return true;
  }
  const { intent, confidence } = classifyIntent(text);
  return intent === "no_lot_number" && confidence >= 0.65;
}

export function isCancelPhrase(text) {
  const lower = unifyUnicode(text);
  return (WORDS_CONFIG.cancelPhrases || []).some((p) => lower.includes(p.toLowerCase()));
}

export function parseLotNumberInput(text) {
  const res = parseUtterance(text);
  if (res.lotNumber) return res.lotNumber;
  const num = wordsToNumber(text, false);
  return num !== null ? String(num) : null;
}

export function parseDisputeCategory(text) {
  const lower = String(text || "").toLowerCase();
  if (/weight|weigh|எடை|वजन/i.test(lower)) return "Weight";
  if (/rate|price|விலை|भाव|रेट/i.test(lower)) return "Rate";
  if (/payment|money|pay|பணம்|पैसा|भुगतान|பேமெண்ட்|पेमेंट/i.test(lower)) return "Payment";
  return null;
}

export function resolveDisputeLotStep(text) {
  const lotNum = parseLotNumberInput(text);
  if (!lotNum) {
    return { action: "ASK_LOT" };
  }
  const lot = getLot(lotNum);
  if (!lot) {
    return { action: "NOT_FOUND", lotNumber: lotNum };
  }
  return { action: "ASK_TYPE", lot };
}

export function confirmAndCreateDisputeTicket({ lotNumber, category }) {
  if (!lotNumber || !category) return null;
  const lot = getLot(lotNumber);
  if (!lot) return null;
  return createTicket({
    lotNumber: lot.lotNumber,
    commodity: lot.commodity || "unknown",
    issueType: `Dispute - ${category}`,
    isDispute: true
  });
}
