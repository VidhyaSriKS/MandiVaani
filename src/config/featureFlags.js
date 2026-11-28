/* ============================================================================
 * Feature Flags for MandiVaani
 * ---------------------------------------------------------------------------
 * EMBEDDING_INTENT_ENABLED defaults to false so the app starts offline with
 * zero model downloads. The rules + TF-IDF matcher remain the default.
 * ============================================================================ */

export const EMBEDDING_INTENT_ENABLED = false;
export const DEBUG_UI = false;

export const EMBEDDING_MODEL_ID = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
export const EMBEDDING_TIMEOUT_MS = 10000;

export function isDebugUiEnabled() {
  if (DEBUG_UI) return true;
  try {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("debug") === "1";
    }
  } catch {
    // ignore
  }
  return false;
}

export function isEmbeddingIntentEnabled() {
  if (EMBEDDING_INTENT_ENABLED) return true;
  try {
    if (typeof localStorage !== "undefined") {
      return localStorage.getItem("mandivaani_embedding_intent") === "true";
    }
  } catch {
    // ignore
  }
  return false;
}
