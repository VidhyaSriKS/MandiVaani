/* ============================================================================
 * Web Worker: Optional On-Device Sentence-Embedding Intent Classifier
 * ---------------------------------------------------------------------------
 * Loads Transformers.js lazily in a background worker so the main UI, mic,
 * and keypad are never blocked. Caches embedded example vectors in IndexedDB.
 * ============================================================================ */

import { env, pipeline } from "@huggingface/transformers";
import { expandIntentTemplates } from "../config/examples.js";
import { EMBEDDING_MODEL_ID } from "../config/featureFlags.js";
import { normalizeText } from "../lib/normalize.js";

// Ensure no local-model path assumption breaks remote Hugging Face fetch when enabled
env.allowLocalModels = false;

const DB_NAME = "mandivaani_embeddings_db";
const STORE_NAME = "exampleVectors";

let extractor = null;
let cachedExamples = null;

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readCachedVectors(cacheKey) {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(cacheKey);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function writeCachedVectors(cacheKey, vectors) {
  try {
    const db = await openDb();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(vectors, cacheKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // IndexedDB unavailable — keep vectors in memory only
  }
}

function cosineSim(a, b) {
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

async function embedOne(text) {
  const clean = normalizeText(text, { mapTransliterations: false });
  const out = await extractor(clean, { pooling: "mean", normalize: true });
  return Array.from(out.data);
}

async function initModel() {
  if (extractor && cachedExamples) {
    self.postMessage({ type: "ready" });
    return;
  }

  extractor = await pipeline("feature-extraction", EMBEDDING_MODEL_ID, {
    dtype: "q8",
    progress_callback: (info) => {
      if (info && typeof info.progress === "number") {
        self.postMessage({ type: "progress", progress: Math.round(info.progress) });
      }
    }
  });

  const grouped = expandIntentTemplates();
  const flat = [];
  for (const [intent, phrases] of Object.entries(grouped)) {
    for (const phrase of phrases) {
      flat.push({ intent, text: phrase });
    }
  }

  const cacheKey = `${EMBEDDING_MODEL_ID}:${flat.length}`;
  const stored = await readCachedVectors(cacheKey);
  if (stored && Array.isArray(stored) && stored.length === flat.length) {
    cachedExamples = stored;
  } else {
    const embedded = [];
    for (const item of flat) {
      const vec = await embedOne(item.text);
      embedded.push({ intent: item.intent, vec });
    }
    cachedExamples = embedded;
    await writeCachedVectors(cacheKey, embedded);
  }

  self.postMessage({ type: "ready" });
}

self.onmessage = async (event) => {
  const { type, id, text } = event.data || {};

  if (type === "init") {
    try {
      await initModel();
    } catch (err) {
      self.postMessage({ type: "error", message: String(err && err.message ? err.message : err) });
    }
    return;
  }

  if (type === "classify") {
    try {
      if (!extractor || !cachedExamples) {
        self.postMessage({ type: "result", id, error: "not-ready" });
        return;
      }
      const qVec = await embedOne(text);
      let bestIntent = "status";
      let bestScore = 0;

      for (const ex of cachedExamples) {
        const sim = cosineSim(qVec, ex.vec);
        if (sim > bestScore) {
          bestScore = sim;
          bestIntent = ex.intent;
        }
      }

      self.postMessage({
        type: "result",
        id,
        intent: bestIntent,
        confidence: Number(bestScore.toFixed(4))
      });
    } catch (err) {
      self.postMessage({
        type: "result",
        id,
        error: String(err && err.message ? err.message : err)
      });
    }
  }
};
