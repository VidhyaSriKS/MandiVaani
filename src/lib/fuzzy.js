/* ============================================================================
 * Levenshtein Fuzzy Word Matcher
 * ---------------------------------------------------------------------------
 * Length-aware edit distance matching for commodity names, status words,
 * and keywords so minor ASR/typing misspellings (e.g. "manjhal", "turmric")
 * still resolve cleanly.
 * ============================================================================ */

/**
 * Compute Levenshtein edit distance between two strings.
 */
export function levenshtein(a, b) {
  const s = String(a || "");
  const t = String(b || "");
  const m = s.length;
  const n = t.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  let curr = new Array(n + 1);

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

/**
 * Length-aware maximum allowed edit distance.
 * Very short words (<= 3 chars) require exact match to avoid false positives.
 */
export function maxAllowedDistance(wordLen) {
  if (wordLen <= 3) return 0;
  if (wordLen <= 6) return 1;
  if (wordLen <= 10) return 2;
  return 3;
}

/**
 * Find the closest candidate in `candidates` for a single `token`.
 * Returns { match, distance } or null.
 */
export function fuzzyMatchWord(token, candidates) {
  const clean = String(token || "").trim().toLowerCase();
  if (!clean) return null;

  let bestMatch = null;
  let bestDist = Infinity;

  for (const cand of candidates) {
    const c = String(cand).toLowerCase();
    if (c === clean) return { match: cand, distance: 0 };
    if (c.includes(" ")) continue; // Multi-word phrases handled by substring check

    const limit = maxAllowedDistance(Math.max(clean.length, c.length));
    if (limit === 0) continue;
    if (Math.abs(clean.length - c.length) > limit) continue;

    const dist = levenshtein(clean, c);
    if (dist <= limit && dist < bestDist) {
      bestDist = dist;
      bestMatch = cand;
    }
  }

  return bestMatch ? { match: bestMatch, distance: bestDist } : null;
}

/**
 * Match a sentence against a { canonicalKey: [synonyms...] } map using
 * exact word/phrase matching first, then token-level fuzzy matching.
 */
export function fuzzyFindInMap(normalizedText, synonymMap) {
  if (!normalizedText) return null;
  const lower = normalizedText.toLowerCase();
  const tokens = lower.split(/\s+/).filter(Boolean);

  // 1. Exact phrase/word pass
  for (const [canonical, synonyms] of Object.entries(synonymMap)) {
    for (const syn of synonyms) {
      const s = syn.toLowerCase();
      if (/^[a-z0-9\s]+$/.test(s)) {
        const escaped = s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (new RegExp(`\\b${escaped}\\b`, "i").test(lower)) {
          return canonical;
        }
      } else if (lower.includes(s)) {
        return canonical;
      }
    }
  }

  // 2. Fuzzy token pass
  let bestCanonical = null;
  let bestDist = Infinity;

  for (const tok of tokens) {
    if (/^\d+$/.test(tok)) continue;
    for (const [canonical, synonyms] of Object.entries(synonymMap)) {
      const hit = fuzzyMatchWord(tok, synonyms);
      if (hit && hit.distance < bestDist) {
        bestDist = hit.distance;
        bestCanonical = canonical;
      }
    }
  }

  return bestCanonical;
}
