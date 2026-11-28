import { WORDS_CONFIG } from "../config/words.js";
import { fuzzyFindInMap } from "./fuzzy.js";
import { normalizeText, unifyUnicode } from "./normalize.js";

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function textMatchesKeyword(lowerText, keyword) {
  const kw = keyword.toLowerCase();
  if (/^[a-z0-9]+$/.test(kw)) {
    return new RegExp(`\\b${escapeRegex(kw)}\\b`, "i").test(lowerText);
  }
  return lowerText.includes(kw);
}

/**
 * Convert digits or English/Tamil/Hindi number words in a phrase to an integer.
 * When fromEnd is true, returns the last number sequence (useful right before bag units).
 */
export function wordsToNumber(phrase, fromEnd = false) {
  if (!phrase) return null;

  const normalized = unifyUnicode(phrase).replace(/[-,.:#]/g, " ");
  const tokens = normalized.split(/\s+/).filter(Boolean);
  const wordMap = WORDS_CONFIG.numberWords;

  const numbersFound = [];
  let total = 0;
  let current = null;
  let expectingUnit = false;

  const pushCurrent = () => {
    if (current !== null || total > 0) {
      numbersFound.push(total + (current || 0));
      total = 0;
      current = null;
      expectingUnit = false;
    }
  };

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      pushCurrent();
      numbersFound.push(parseInt(token, 10));
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(wordMap, token)) {
      const val = wordMap[token];

      // Start a separate number if the previous number was already complete
      if (current !== null && val < 100 && !expectingUnit) {
        pushCurrent();
      }

      if (val === 1000) {
        total += (current === null || current === 0 ? 1 : current) * 1000;
        current = 0;
        expectingUnit = true;
      } else if (val === 100) {
        current = (current === null || current === 0 ? 1 : current) * 100;
        expectingUnit = true;
      } else if (val >= 20 && val < 100 && val % 10 === 0) {
        current = (current || 0) + val;
        expectingUnit = true;
      } else {
        current = (current || 0) + val;
        expectingUnit = false;
      }
    } else {
      pushCurrent();
    }
  }
  pushCurrent();

  if (numbersFound.length === 0) return null;
  return fromEnd ? numbersFound[numbersFound.length - 1] : numbersFound[0];
}

function extractLotNumber(text) {
  const prefixes = [...WORDS_CONFIG.lotPrefixes]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegex)
    .join("|");

  const regex = new RegExp(`(?:${prefixes})\\s*[:#-]?\\s*([^\\n,.]+)`, "i");
  const match = text.match(regex);
  if (match && match[1]) {
    const num = wordsToNumber(match[1].trim(), false);
    if (num !== null) return String(num);
  }
  return null;
}

function extractCommodity(text) {
  const normalized = normalizeText(text, { mapTransliterations: false });
  return fuzzyFindInMap(normalized, WORDS_CONFIG.commoditySynonyms);
}

function extractBags(text) {
  const units = [...WORDS_CONFIG.bagUnits]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegex)
    .join("|");

  // Match Unicode letters (ASCII, Tamil \u0B80-\u0BFF, Devanagari \u0900-\u097F) and digits
  const regex = new RegExp(
    `([a-zA-Z0-9\\u0900-\\u097F\\u0B80-\\u0BFF\\s-]+?)\\s+(?:${units})(?:$|\\s|[,.])`,
    "i"
  );
  const match = text.match(regex);
  if (match && match[1]) {
    const words = match[1].trim().split(/\s+/);
    const tail = words.slice(-5).join(" ");
    const num = wordsToNumber(tail, true);
    if (num !== null) return num;
  }
  return null;
}

function extractIssueType(text) {
  const normalized = normalizeText(text, { mapTransliterations: true });
  for (const entry of WORDS_CONFIG.issueKeywords) {
    if (entry.keywords.some((kw) => textMatchesKeyword(normalized, kw))) {
      return entry.type;
    }
  }
  // Also check raw lowercased text for multi-script keywords
  const lower = unifyUnicode(text);
  for (const entry of WORDS_CONFIG.issueKeywords) {
    if (entry.keywords.some((kw) => textMatchesKeyword(lower, kw))) {
      return entry.type;
    }
  }
  return "status_check";
}

export function getIssueLabel(issueType) {
  const found = WORDS_CONFIG.issueKeywords.find((entry) => entry.type === issueType);
  return found ? found.label : "status check";
}

/**
 * Pure parser returning { lotNumber, commodity, bags, issueType } from any utterance.
 */
export function parseUtterance(sentence) {
  const text = unifyUnicode((sentence || "").trim());
  return {
    lotNumber: extractLotNumber(text),
    commodity: extractCommodity(text),
    bags: extractBags(text),
    issueType: extractIssueType(text)
  };
}

function extractStatusWithNegation(text) {
  const normalized = normalizeText(text, { mapTransliterations: true });
  const lower = unifyUnicode(text);
  const combined = `${normalized} ${lower}`;

  // Negated status phrases: "not done", "not weighed", "not received", "not paid", "not updated"
  if (
    /\bnot\s+(done|weighed|completed|complete|paid|received|settled|updated)\b|\b(done|weighed|paid|received|settled|updated)\s+not\b|முடியவில்லை|வரவில்லை|नहीं\s+(हुई|हुआ|मिले|मिला)/i.test(
      combined
    )
  ) {
    return { statusWord: "pending", statusExact: true };
  }

  // Strip negation tokens before matching positive status words so "don't" never fuzzy-matches "done"
  const negationSet = new Set(
    (WORDS_CONFIG.negationWords || []).map((w) => w.toLowerCase())
  );
  const filteredTokens = normalized
    .split(/\s+/)
    .filter((tok) => tok && !negationSet.has(tok) && tok !== "t");
  const cleanForStatus = filteredTokens.join(" ");

  const statusWord = fuzzyFindInMap(cleanForStatus, WORDS_CONFIG.statusWords || {});
  return { statusWord, statusExact: Boolean(statusWord) };
}

/**
 * Extended slot extractor returning core slots plus statusWord and dateWord.
 */
export function extractSlots(sentence) {
  const core = parseUtterance(sentence);
  const normalized = normalizeText(sentence, { mapTransliterations: true });
  const { statusWord } = extractStatusWithNegation(sentence);
  return {
    ...core,
    statusWord,
    dateWord: fuzzyFindInMap(normalized, WORDS_CONFIG.dateWords || {})
  };
}
