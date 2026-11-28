/* ============================================================================
 * Text Normalisation for Multilingual Mandi Queries
 * ---------------------------------------------------------------------------
 * Handles Unicode NFC normalisation, Tamil/Devanagari digit conversion,
 * punctuation stripping, and transliteration/number-word mapping driven by
 * src/config/words.js.
 * ============================================================================ */

import { WORDS_CONFIG } from "../config/words.js";

const TAMIL_DIGITS = {
  "௦": "0", "௧": "1", "௨": "2", "௩": "3", "௪": "4",
  "௫": "5", "௬": "6", "௭": "7", "௮": "8", "௯": "9"
};

const DEVANAGARI_DIGITS = {
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4",
  "५": "5", "६": "6", "७": "7", "८": "8", "९": "9"
};

/**
 * Unify Unicode representation (NFC), convert Tamil/Devanagari numerals to
 * ASCII digits, and lowercase ASCII letters.
 */
export function unifyUnicode(text) {
  let s = String(text || "").normalize("NFC");
  s = s.replace(/[௦-௯]/g, (ch) => TAMIL_DIGITS[ch] || ch);
  s = s.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] || ch);
  return s.toLowerCase();
}

/**
 * Strip punctuation while preserving letters (ASCII, Tamil, Devanagari),
 * digits, and whitespace.
 */
export function stripPunctuation(text) {
  return String(text || "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[.,!?;:"'()[\]{}|/\\—–\-:#।]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Normalize text for slot extraction and intent matching.
 * Optionally maps transliteration loanwords (e.g. லாட் -> lot, பேமெண்ட் -> payment).
 */
export function normalizeText(text, { mapTransliterations = true } = {}) {
  let s = stripPunctuation(unifyUnicode(text));
  if (!s) return "";

  if (mapTransliterations && WORDS_CONFIG.transliterations) {
    const tokens = s.split(/\s+/);
    const mapped = tokens.map((tok) =>
      Object.prototype.hasOwnProperty.call(WORDS_CONFIG.transliterations, tok)
        ? WORDS_CONFIG.transliterations[tok]
        : tok
    );
    s = mapped.join(" ");
  }

  return s;
}

/**
 * Map standalone number words in a normalized string to ASCII digit strings
 * where possible (useful for intent matching).
 */
export function normalizeNumberTokens(text) {
  const tokens = normalizeText(text).split(/\s+/).filter(Boolean);
  return tokens
    .map((tok) =>
      Object.prototype.hasOwnProperty.call(WORDS_CONFIG.numberWords, tok)
        ? String(WORDS_CONFIG.numberWords[tok])
        : tok
    )
    .join(" ");
}
