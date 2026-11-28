/* ============================================================================
 * Optional On-Device Embedding Intent Wrapper
 * ---------------------------------------------------------------------------
 * Manages the background Web Worker with a 10-second timeout and always falls
 * back silently to the offline rules/TF-IDF matcher (src/lib/intentMatcher.js).
 * ============================================================================ */

import { EMBEDDING_TIMEOUT_MS, isEmbeddingIntentEnabled } from "../config/featureFlags.js";
import { classifyIntent } from "./intentMatcher.js";

let worker = null;
let modelReady = false;
let modelFailed = false;
let reqCounter = 0;
const pending = new Map();

/**
 * Pure cosine similarity helper (also used in offline unit tests).
 */
export function cosineSimilarity(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

/**
 * Match a query embedding vector against pre-embedded example vectors.
 */
export function matchByEmbeddings(queryVec, embeddedExamples) {
  let bestIntent = "status";
  let bestScore = 0;
  for (const ex of embeddedExamples) {
    const sim = cosineSimilarity(queryVec, ex.vec);
    if (sim > bestScore) {
      bestScore = sim;
      bestIntent = ex.intent;
    }
  }
  return {
    intent: bestIntent,
    confidence: Number(bestScore.toFixed(4))
  };
}

/**
 * Lazily start the background Web Worker after the main UI has mounted.
 * Enforces a 10-second timeout; any failure silently leaves rules active.
 */
export function initEmbeddingClassifier({ onProgress, onReady, onFallback } = {}) {
  if (!isEmbeddingIntentEnabled() || typeof Worker === "undefined") {
    if (onFallback) onFallback();
    return () => {};
  }
  if (modelReady) {
    if (onReady) onReady();
    return () => {};
  }
  if (modelFailed) {
    if (onFallback) onFallback();
    return () => {};
  }

  let settled = false;
  const timeoutId = setTimeout(() => {
    if (settled) return;
    settled = true;
    modelFailed = true;
    if (worker) {
      worker.terminate();
      worker = null;
    }
    if (onFallback) onFallback();
  }, EMBEDDING_TIMEOUT_MS);

  try {
    worker = new Worker(new URL("../workers/embeddingWorker.js", import.meta.url), {
      type: "module"
    });
  } catch {
    clearTimeout(timeoutId);
    modelFailed = true;
    if (onFallback) onFallback();
    return () => {};
  }

  worker.onmessage = (event) => {
    const msg = event.data || {};
    if (msg.type === "progress" && onProgress) {
      onProgress(msg.progress);
    } else if (msg.type === "ready") {
      settled = true;
      clearTimeout(timeoutId);
      modelReady = true;
      if (onReady) onReady();
    } else if (msg.type === "error") {
      settled = true;
      clearTimeout(timeoutId);
      modelFailed = true;
      if (onFallback) onFallback();
    } else if (msg.type === "result") {
      const resolver = pending.get(msg.id);
      if (resolver) {
        pending.delete(msg.id);
        resolver(msg);
      }
    }
  };

  worker.onerror = () => {
    if (!settled) {
      settled = true;
      clearTimeout(timeoutId);
    }
    modelFailed = true;
    if (onFallback) onFallback();
  };

  worker.postMessage({ type: "init" });

  return () => {
    clearTimeout(timeoutId);
  };
}

/**
 * Classify a query using the on-device embedding model if ready, otherwise
 * fall back silently to the offline rules/TF-IDF matcher.
 * Returns { intent, confidence, source: "model" | "rules" }.
 */
export async function classifyWithFallback(text) {
  if (!isEmbeddingIntentEnabled() || !modelReady || modelFailed || !worker) {
    return { ...classifyIntent(text), source: "rules" };
  }

  const id = ++reqCounter;
  const modelResult = await new Promise((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      resolve(null);
    }, 3000);

    pending.set(id, (msg) => {
      clearTimeout(timer);
      if (msg.error || !msg.intent) {
        resolve(null);
      } else {
        resolve({ intent: msg.intent, confidence: msg.confidence, source: "model" });
      }
    });

    try {
      worker.postMessage({ type: "classify", id, text });
    } catch {
      clearTimeout(timer);
      pending.delete(id);
      resolve(null);
    }
  });

  if (modelResult) return modelResult;
  return { ...classifyIntent(text), source: "rules" };
}
