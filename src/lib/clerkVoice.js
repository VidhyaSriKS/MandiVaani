/* ============================================================================
 * Clerk Voice-Assisted Lot Entry (Clerk Page Only)
 * ---------------------------------------------------------------------------
 * Parses English/code-mixed clerk dictation into a form DRAFT, builds
 * non-destructive partial updates for existing lots, validates fields before
 * saving, and formats the spoken read-back.
 * Must NEVER be imported by any Farmer-page module.
 * ============================================================================ */

import { WORDS_CONFIG } from "../config/words.js";
import { fuzzyFindInMap } from "./fuzzy.js";
import { parseUtterance, wordsToNumber } from "./parseUtterance.js";
import { formatHumanDate } from "./statusText.js";

export const ALLOWED_COMMODITIES = ["turmeric", "groundnut", "maize"];

const MONTH_INDEX = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11
};

function toIsoDate(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function parseExpectedDate(text, now = new Date()) {
  const lower = String(text || "").toLowerCase();

  const isoMatch = lower.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];

  if (/\btoday\b/.test(lower)) {
    return toIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  }
  if (/\btomorrow\b/.test(lower)) {
    return toIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  }

  // Match "29 November" or "29 Nov"
  const humanMatch = lower.match(
    /\b(\d{1,2})\s+(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\b/
  );
  if (humanMatch) {
    const day = parseInt(humanMatch[1], 10);
    const mon = MONTH_INDEX[humanMatch[2]];
    const candidate = new Date(now.getFullYear(), mon, day);
    if (candidate.getMonth() === mon && candidate.getDate() === day) {
      return toIsoDate(candidate);
    }
  }

  return null;
}

/**
 * Parse a clerk's spoken lot description into a partial draft object.
 */
export function parseClerkLotUtterance(sentence, now = new Date()) {
  const raw = String(sentence || "").trim();
  const lower = raw.toLowerCase();
  const core = parseUtterance(raw);

  const bagUnitsPattern = [
    ...WORDS_CONFIG.bagUnits,
    ...(WORDS_CONFIG.clerkBagAliases || [])
  ]
    .sort((a, b) => b.length - a.length)
    .map((u) => u.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");

  // Strict lot number extraction for clerk voice: require word boundary on lot/aliases
  // and never treat "<N> bags/backs/box/pags" as a lot number.
  const allLotPrefixes = [
    ...WORDS_CONFIG.lotPrefixes,
    ...(WORDS_CONFIG.clerkLotAliases || [])
  ]
    .sort((a, b) => b.length - a.length)
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");

  let lotNumber = null;
  const strictLotRegex = new RegExp(
    `\\b(?:${allLotPrefixes})\\s*[:#-]?\\s*(\\d+)(?!\\s*(?:${bagUnitsPattern}))\\b`,
    "i"
  );
  const strictMatch = lower.match(strictLotRegex);
  if (strictMatch && strictMatch[1]) {
    lotNumber = strictMatch[1];
  }

  // Extract bags using both standard bagUnits and clerkBagAliases (e.g. "5 backs of groundnut")
  let bags = core.bags;
  const negBags = lower.match(new RegExp(`(-\\d+)\\s+(?:${bagUnitsPattern})\\b`, "i"));
  if (negBags) {
    bags = parseInt(negBags[1], 10);
  } else if (bags === null) {
    const clerkBagsMatch = lower.match(new RegExp(`\\b(\\d+)\\s+(?:${bagUnitsPattern})\\b`, "i"));
    if (clerkBagsMatch && clerkBagsMatch[1]) {
      bags = parseInt(clerkBagsMatch[1], 10);
    }
  }

  if (!lotNumber && core.lotNumber && String(core.lotNumber) !== String(bags)) {
    lotNumber = core.lotNumber;
  }

  // Weighment status
  let weighmentStatus = null;
  if (/\b(not\s+weighed|weighment\s+pending|weighment\s+not\s+done)\b/i.test(lower)) {
    weighmentStatus = "Pending";
  } else if (/\b(weighed|weighment\s+done)\b/i.test(lower)) {
    weighmentStatus = "Done";
  }

  // Payment status
  let paymentStatus = null;
  if (/\b(payment\s+pending|payment\s+not\s+received|not\s+received|unpaid)\b/i.test(lower)) {
    paymentStatus = "Pending";
  } else if (/\b(payment\s+paid|paid|settled)\b/i.test(lower)) {
    paymentStatus = "Paid";
  }

  // Expected payment date
  const expectedPaymentDate = parseExpectedDate(raw, now);

  // Clerk note ("note ...")
  let clerkNote = null;
  const noteMatch = raw.match(/\bnote\s+(.+)$/i);
  if (noteMatch && noteMatch[1]) {
    clerkNote = noteMatch[1].trim();
  }

  return {
    lotNumber,
    commodity: core.commodity,
    bags,
    weighmentStatus,
    paymentStatus,
    expectedPaymentDate,
    clerkNote
  };
}

/**
 * Guard against add-vs-edit ambiguity by looking up the spoken lot number
 * BEFORE filling the form.
 */
export function evaluateClerkVoiceTarget(parsed, openLot = null, lookupLot = null) {
  if (openLot) {
    const openNum = String(openLot.lotNumber).trim();
    if (!parsed.lotNumber) {
      return {
        status: "CONFIRM_APPLY_TO_OPEN",
        message: `I didn't hear a lot number. Apply to Lot ${openNum}?`,
        openLot
      };
    }
    if (String(parsed.lotNumber).trim() !== openNum) {
      return {
        status: "CONFIRM_OPEN_DIFFERENT",
        message: `You said Lot ${parsed.lotNumber} but Lot ${openNum} is open. Open Lot ${parsed.lotNumber} instead?`,
        targetLotNumber: String(parsed.lotNumber).trim(),
        openLot
      };
    }
    return {
      status: "READY_EDIT",
      targetLotNumber: openNum,
      existingLot: openLot
    };
  }

  if (!parsed.lotNumber) {
    return {
      status: "ASK_LOT_NUMBER",
      message: "I didn't hear a lot number. Please say or type a lot number."
    };
  }

  const existingLot = lookupLot ? lookupLot(parsed.lotNumber) : null;
  if (existingLot) {
    return {
      status: "CONFIRM_UPDATE_EXISTING",
      existingLot,
      message: `Lot ${existingLot.lotNumber} already exists: ${existingLot.commodity}, ${existingLot.bags} bags, weighment ${existingLot.weighmentStatus || "Empty"}, payment ${existingLot.paymentStatus || "Empty"}.`
    };
  }

  return {
    status: "READY_ADD",
    targetLotNumber: String(parsed.lotNumber).trim(),
    existingLot: null
  };
}

function formatFieldList(fieldsObj, keys, now) {
  const parts = [];
  for (const k of keys) {
    const v = fieldsObj[k];
    if (v === null || v === undefined || v === "") continue;
    if (k === "lotNumber") parts.push(`Lot ${v}`);
    else if (k === "commodity") parts.push(v);
    else if (k === "bags") parts.push(`${v} bags`);
    else if (k === "weighmentStatus") parts.push(`weighment ${String(v).toLowerCase()}`);
    else if (k === "paymentStatus") parts.push(`payment ${String(v).toLowerCase()}`);
    else if (k === "expectedPaymentDate") {
      const todayIso = toIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
      const label = v === todayIso ? "today" : formatHumanDate(v, "en-IN");
      parts.push(`expected ${label}`);
    } else if (k === "clerkNote") {
      parts.push(`note ${v}`);
    }
  }
  return parts;
}

/**
 * Format human-readable read-back sentence for the clerk draft.
 */
export function formatClerkReadback(draft, updatedFields = [], now = new Date()) {
  const allKeys = [
    "lotNumber",
    "commodity",
    "bags",
    "weighmentStatus",
    "paymentStatus",
    "expectedPaymentDate",
    "clerkNote"
  ];
  const spokenSet = new Set(updatedFields.length > 0 ? updatedFields : allKeys);
  const spokenKeys = allKeys.filter((k) => spokenSet.has(k));
  const unchangedKeys = allKeys.filter((k) => !spokenSet.has(k));

  const spokenParts = formatFieldList(draft, spokenKeys, now);
  const unchangedParts = formatFieldList(draft, unchangedKeys, now);

  const spokenSummary = spokenParts.length > 0 ? `You said: ${spokenParts.join(", ")}` : "";
  const unchangedSummary =
    unchangedParts.length > 0 ? `Unchanged: ${unchangedParts.join(", ")}` : "";

  if (!spokenSummary && !unchangedSummary) {
    return {
      spokenSummary: "",
      unchangedSummary: "",
      readbackText: "Draft is empty. Please fill in the fields."
    };
  }

  const combined = [spokenSummary, unchangedSummary].filter(Boolean).join(". ");
  return {
    spokenSummary,
    unchangedSummary,
    readbackText: `${combined}. Save?`
  };
}

/**
 * Build a form draft from spoken fields and an optional existing lot.
 * Only spoken fields overwrite existing values; missing fields are never guessed.
 */
export function buildClerkDraft(parsed, existingLot = null, now = new Date()) {
  const updatedFields = [];
  const warnings = [];

  if (existingLot) {
    const draft = {
      lotNumber: String(existingLot.lotNumber),
      commodity: existingLot.commodity || "",
      bags: String(existingLot.bags ?? ""),
      weighmentStatus: existingLot.weighmentStatus ?? "",
      paymentStatus: existingLot.paymentStatus ?? "",
      expectedPaymentDate: existingLot.expectedPaymentDate || "",
      clerkNote: existingLot.clerkNote || ""
    };

    for (const key of [
      "commodity",
      "bags",
      "weighmentStatus",
      "paymentStatus",
      "expectedPaymentDate",
      "clerkNote"
    ]) {
      const val = parsed[key];
      if (val !== null && val !== undefined && val !== "") {
        draft[key] = key === "bags" ? String(val) : val;
        updatedFields.push(key);
      }
    }

    if (
      updatedFields.includes("commodity") &&
      existingLot.commodity &&
      draft.commodity !== existingLot.commodity
    ) {
      warnings.push(
        `Commodity change: ${existingLot.commodity} to ${draft.commodity}. Check this is correct.`
      );
    }

    if (updatedFields.includes("bags") && Number(existingLot.bags) > 0) {
      const oldBags = Number(existingLot.bags);
      const newBags = Number(draft.bags);
      if (Math.abs(newBags - oldBags) / oldBags > 0.5) {
        warnings.push(
          `Bag count change: ${oldBags} to ${newBags} bags (>50%). Check this is correct.`
        );
      }
    }

    const { spokenSummary, unchangedSummary, readbackText } = formatClerkReadback(
      draft,
      updatedFields,
      now
    );

    return {
      draft,
      existingLot,
      updatedFields,
      warnings,
      requiresSecondConfirm: warnings.length > 0,
      spokenSummary,
      unchangedSummary,
      readbackText
    };
  }

  const draft = {
    lotNumber: parsed.lotNumber || "",
    commodity: parsed.commodity || "",
    bags: parsed.bags !== null && parsed.bags !== undefined ? String(parsed.bags) : "",
    weighmentStatus: parsed.weighmentStatus || "",
    paymentStatus: parsed.paymentStatus || "",
    expectedPaymentDate: parsed.expectedPaymentDate || "",
    clerkNote: parsed.clerkNote || ""
  };

  for (const [k, v] of Object.entries(draft)) {
    if (v !== "") updatedFields.push(k);
  }

  const { spokenSummary, unchangedSummary, readbackText } = formatClerkReadback(
    draft,
    updatedFields,
    now
  );

  return {
    draft,
    existingLot: null,
    updatedFields,
    warnings,
    requiresSecondConfirm: false,
    spokenSummary,
    unchangedSummary,
    readbackText
  };
}

/**
 * Validate a lot draft before saving. Never guesses missing required fields.
 */
export function validateLotDraft(draft, { isNew = true, existingLots = [] } = {}) {
  const lotStr = String(draft.lotNumber || "").trim();
  if (!/^[1-9]\d*$/.test(lotStr)) {
    return { valid: false, error: "Lot number must be a positive whole number." };
  }

  if (isNew && existingLots.some((l) => String(l.lotNumber).trim() === lotStr)) {
    return {
      valid: false,
      error: `Lot ${lotStr} already exists. Use Edit instead.`
    };
  }

  const rawComm = String(draft.commodity || "").trim();
  const canonicalComm = ALLOWED_COMMODITIES.includes(rawComm.toLowerCase())
    ? rawComm.toLowerCase()
    : fuzzyFindInMap(rawComm.toLowerCase(), WORDS_CONFIG.commoditySynonyms);

  if (!canonicalComm || !ALLOWED_COMMODITIES.includes(canonicalComm)) {
    return {
      valid: false,
      error: "Please select a valid commodity (turmeric, groundnut, or maize)."
    };
  }

  const bagsNum = Number(draft.bags);
  if (draft.bags === "" || draft.bags === null || !Number.isInteger(bagsNum) || bagsNum <= 0) {
    return { valid: false, error: "Bags must be a positive whole number." };
  }

  const dateStr = String(draft.expectedPaymentDate || "").trim();
  if (dateStr) {
    const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) {
      return { valid: false, error: "Expected payment date must be YYYY-MM-DD." };
    }
    const y = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10) - 1;
    const da = parseInt(m[3], 10);
    const check = new Date(y, mo, da);
    if (check.getFullYear() !== y || check.getMonth() !== mo || check.getDate() !== da) {
      return { valid: false, error: "Expected payment date is not a valid calendar date." };
    }
  }

  return {
    valid: true,
    error: "",
    normalizedLot: {
      lotNumber: lotStr,
      commodity: canonicalComm,
      bags: bagsNum,
      weighmentStatus: draft.weighmentStatus || "",
      paymentStatus: draft.paymentStatus || "",
      expectedPaymentDate: dateStr,
      clerkNote: String(draft.clerkNote || "").trim()
    }
  };
}

export const STATUS_MESSAGE_TIMEOUT_MS = 4000;

export const INITIAL_VOICE_UI = Object.freeze({
  heardText: "",
  feedbackType: "",
  feedbackText: "",
  draft: null,
  pendingPrompt: null,
  confirmDiscardOpen: false,
  confirmArmed: false,
  processing: false
});

/**
 * Return a fresh cleared voice UI state object.
 */
export function createClearedVoiceUi() {
  return {
    heardText: "",
    feedbackType: "",
    feedbackText: "",
    draft: null,
    pendingPrompt: null,
    confirmDiscardOpen: false,
    confirmArmed: false,
    processing: false
  };
}

/**
 * True when any voice message, draft banner, prompt, or error is visible.
 */
export function hasActiveVoiceMessage(voiceUi) {
  if (!voiceUi) return false;
  return Boolean(
    voiceUi.feedbackText ||
      voiceUi.heardText ||
      voiceUi.draft ||
      voiceUi.pendingPrompt ||
      voiceUi.confirmDiscardOpen
  );
}
