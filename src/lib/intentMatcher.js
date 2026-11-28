/* ============================================================================
 * Offline Intent Classifier (Character N-Gram TF-IDF + Cosine Similarity)
 * ---------------------------------------------------------------------------
 * Zero API keys, zero network calls. Builds a TF-IDF index over 3-gram and
 * 4-gram character windows from src/config/examples.js (plus any learned
 * examples saved in localStorage by the clerk).
 * ============================================================================ */

import { expandIntentTemplates } from "../config/examples.js";
import { stripPunctuation, unifyUnicode } from "./normalize.js";

export const LEARNED_EXAMPLES_KEY = "mandivaani_learned_examples";

/**
 * Prepare text for character n-gram extraction:
 * - Unicode NFC + lowercased + stripped punctuation
 * - Digits collapsed to '#' so "lot 42" and "lot 17" share n-grams
 */
function prepForNgrams(text) {
  return stripPunctuation(unifyUnicode(text)).replace(/\d+/g, "#");
}

/**
 * Extract character 3-grams and 4-grams with word boundary padding.
 */
export function charNgrams(text) {
  const cleaned = prepForNgrams(text);
  if (!cleaned) return [];

  const padded = ` ${cleaned} `;
  const grams = [];

  for (let n = 3; n <= 4; n++) {
    if (padded.length < n) continue;
    for (let i = 0; i <= padded.length - n; i++) {
      grams.push(padded.slice(i, i + n));
    }
  }

  // Also include whole tokens for short-keyword precision
  for (const tok of cleaned.split(/\s+/)) {
    if (tok && tok !== "#") {
      grams.push(`w:${tok}`);
    }
  }

  return grams;
}

function readLearnedExamples() {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(LEARNED_EXAMPLES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Build a TF-IDF model from static + template examples + learned examples.
 */
export function createIntentMatcher(extraExamples = []) {
  const grouped = expandIntentTemplates();
  const docs = [];

  for (const [intent, phrases] of Object.entries(grouped)) {
    for (const phrase of phrases) {
      docs.push({ intent, text: phrase });
    }
  }

  const learned = [...readLearnedExamples(), ...extraExamples];
  for (const item of learned) {
    if (item && item.intent && item.text) {
      docs.push({ intent: item.intent, text: item.text });
    }
  }

  // Document frequency for each n-gram
  const df = new Map();
  const docGrams = docs.map((doc) => {
    const grams = charNgrams(doc.text);
    const unique = new Set(grams);
    for (const g of unique) {
      df.set(g, (df.get(g) || 0) + 1);
    }
    return { ...doc, grams };
  });

  const N = docGrams.length;
  const idf = new Map();
  for (const [g, count] of df.entries()) {
    idf.set(g, Math.log((N + 1) / (count + 1)) + 1);
  }

  const vectorize = (text) => {
    const grams = charNgrams(text);
    if (grams.length === 0) return { vec: new Map(), norm: 0 };

    const tf = new Map();
    for (const g of grams) {
      tf.set(g, (tf.get(g) || 0) + 1);
    }

    const vec = new Map();
    let sumSq = 0;
    for (const [g, freq] of tf.entries()) {
      const weight = (1 + Math.log(freq)) * (idf.get(g) || 1);
      vec.set(g, weight);
      sumSq += weight * weight;
    }

    return { vec, norm: Math.sqrt(sumSq) };
  };

  const indexedDocs = docGrams.map((doc) => ({
    intent: doc.intent,
    text: doc.text,
    ...vectorize(doc.text)
  }));

  const classify = (query) => {
    const { vec: qVec, norm: qNorm } = vectorize(query);
    if (qNorm === 0) {
      return { intent: "status", confidence: 0 };
    }

    // Find best cosine similarity per intent (max + small top-k boost)
    const scoresByIntent = new Map();

    for (const doc of indexedDocs) {
      if (doc.norm === 0) continue;
      let dot = 0;
      for (const [g, w] of qVec.entries()) {
        const dw = doc.vec.get(g);
        if (dw) dot += w * dw;
      }
      const sim = dot / (qNorm * doc.norm);
      if (sim > 0) {
        const list = scoresByIntent.get(doc.intent) || [];
        list.push(sim);
        scoresByIntent.set(doc.intent, list);
      }
    }

    let bestIntent = "status";
    let bestScore = 0;

    for (const [intent, sims] of scoresByIntent.entries()) {
      sims.sort((a, b) => b - a);
      const top1 = sims[0] || 0;
      const top2 = sims[1] || 0;
      const top3 = sims[2] || 0;
      // Weighted blend keeps exact/near matches >= 0.75 while rewarding consistent intent clusters
      const blended = Math.min(1, top1 * 0.85 + ((top2 + top3) / 2) * 0.2);
      if (blended > bestScore) {
        bestScore = blended;
        bestIntent = intent;
      }
    }

    return {
      intent: bestIntent,
      confidence: Number(bestScore.toFixed(4))
    };
  };

  return { classify, size: indexedDocs.length };
}

let cachedMatcher = null;

export function reloadIntentMatcher() {
  cachedMatcher = createIntentMatcher();
  return cachedMatcher;
}

export function classifyIntent(query) {
  if (!cachedMatcher) {
    cachedMatcher = createIntentMatcher();
  }
  return cachedMatcher.classify(query);
}
