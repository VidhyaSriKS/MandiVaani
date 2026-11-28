/* ============================================================================
 * useI18n – Centralised internationalisation hook for MandiVaani
 * ---------------------------------------------------------------------------
 * Usage:
 *   const { t, lang, langShort, setLang } = useI18n();
 *   t("greeting")          → returns the greeting for the current language
 *   t("lotLabel", {lot:42}) → "Lot 42" with placeholder interpolation
 *
 * Language codes stored: "ta-IN", "hi-IN", "en-IN"
 * Short keys used in strings.js: "ta", "hi", "en"
 *
 * Missing-key fallback: returns the English string and logs a console.warn
 * in development so translators can easily spot gaps.
 * ============================================================================ */

import { createContext, createElement, useCallback, useContext, useMemo, useState } from "react";
import strings from "./strings.js";

const STORAGE_KEY = "mandivaani_lang";
const DEFAULT_LANG = "ta-IN";

/**
 * Dev-only check: scan ta and hi strings for leftover Latin [A-Za-z] characters
 * (allowing "MandiVaani", {placeholder} tokens, digits, and punctuation).
 */
export function findLeftoverLatin(strMap) {
  const findings = [];
  for (const [key, entry] of Object.entries(strMap)) {
    for (const langCode of ["ta", "hi"]) {
      const val = entry[langCode];
      const items = Array.isArray(val) ? val : [val];
      for (const item of items) {
        if (typeof item !== "string") continue;
        const cleaned = item
          .replace(/\{[a-zA-Z0-9_]+\}/g, "")
          .replace(/MandiVaani/g, "");
        const match = cleaned.match(/[A-Za-z]+/g);
        if (match) {
          findings.push(`${key}.${langCode}: ${match.join(", ")}`);
        }
      }
    }
  }
  return findings;
}

if (import.meta.env?.DEV) {
  const leftover = findLeftoverLatin(strings);
  if (leftover.length > 0) {
    console.warn(`[i18n] Leftover Latin words in ta/hi strings:\n  ${leftover.join("\n  ")}`);
  }
}

/** Convert BCP-47 "ta-IN" → short key "ta" for the strings object */
function toShort(bcp) {
  return (bcp || DEFAULT_LANG).split("-")[0].toLowerCase();
}

/** Read persisted language or fall back to Tamil */
function readPersistedLang() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && ["ta-IN", "hi-IN", "en-IN"].includes(stored)) return stored;
  } catch {
    // localStorage unavailable (SSR, private mode)
  }
  return DEFAULT_LANG;
}

// ─── React Context so any component can access t() ──────────────────────────

const I18nContext = createContext(null);

/**
 * Provider component – wrap the app (or just the Farmer page) with this.
 * Persists the chosen language in localStorage and restores on load.
 */
export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(readPersistedLang);

  const setLang = useCallback(
    (next) => {
      if (next === lang) return;
      setLangState(next);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore
      }
      if (typeof window !== "undefined" && window.location && typeof window.location.reload === "function") {
        window.location.reload();
      }
    },
    [lang]
  );

  const langShort = useMemo(() => toShort(lang), [lang]);

  /**
   * t(key)             – look up a string in the current language
   * t(key, {lot: 42})  – interpolate {lot} → 42 in the template
   *
   * If the key or language entry is missing, falls back to English and warns.
   */
  const t = useCallback(
    (key, params) => {
      const entry = strings[key];
      if (!entry) {
        if (import.meta.env?.DEV) {
          console.warn(`[i18n] Missing key: "${key}"`);
        }
        return key; // show the raw key as last resort
      }

      let text = entry[langShort];

      // Fallback to English if missing for this language
      if (text === undefined || text === null) {
        if (import.meta.env?.DEV) {
          console.warn(`[i18n] Key "${key}" missing for lang "${langShort}", falling back to en`);
        }
        text = entry.en;
      }

      // For arrays (e.g. exampleChips), return as-is — no interpolation
      if (Array.isArray(text)) return text;

      // Interpolate {param} placeholders
      if (params && typeof text === "string") {
        for (const [k, v] of Object.entries(params)) {
          text = text.replaceAll(`{${k}}`, v ?? "");
        }
      }

      return text;
    },
    [langShort]
  );

  const value = useMemo(
    () => ({ t, lang, langShort, setLang }),
    [t, lang, langShort, setLang]
  );

  return createElement(I18nContext.Provider, { value }, children);
}

/**
 * Hook – call from any component inside the I18nProvider tree.
 * Returns { t, lang, langShort, setLang }.
 */
export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n() must be used inside <I18nProvider>");
  }
  return ctx;
}

export default useI18n;
