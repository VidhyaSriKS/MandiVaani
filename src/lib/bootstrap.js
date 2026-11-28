/* ============================================================================
 * App-Start Sample Data Bootstrap
 * ---------------------------------------------------------------------------
 * Runs once at application startup and seeds localStorage from /lots.json
 * ONLY when no lots key exists yet. Never overwrites existing data.
 * ============================================================================ */

import { LOTS_STORAGE_KEY, listLots, notifyStoreChanged } from "./store.js";

let bootstrapped = false;

export async function bootstrapSampleLots() {
  if (bootstrapped) return listLots();
  bootstrapped = true;

  if (localStorage.getItem(LOTS_STORAGE_KEY) !== null) {
    return listLots();
  }

  const response = await fetch("/lots.json");
  if (!response.ok) {
    throw new Error("Could not load /lots.json");
  }
  const sampleLots = await response.json();
  // Re-check right before writing in case another tab/write populated it
  if (localStorage.getItem(LOTS_STORAGE_KEY) === null) {
    localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(sampleLots));
    notifyStoreChanged();
  }
  return listLots();
}
