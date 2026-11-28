/* ============================================================================
 * Read-Only Lots API & Ticket Creation Store (Farmer + Shared)
 * ---------------------------------------------------------------------------
 * The Farmer page imports ONLY from this module.
 * Lot write operations (saveLot, deleteLot, resetData) live exclusively in
 * src/lib/clerkStore.js and are never exported from here.
 * ============================================================================ */

import { isDebugUiEnabled } from "../config/featureFlags.js";

export const LOTS_STORAGE_KEY = "mandivaani_lots";
export const TICKETS_STORAGE_KEY = "mandivaani_tickets";
export const DISPUTE_COUNTER_KEY = "mandivaani_dispute_counter";
export const QUERY_COUNTER_KEY = "mandivaani_query_counter";
export const QUERY_LOGS_KEY = "mandivaani_query_logs";
export const STORE_EVENT = "mandivaani:store";

export function notifyStoreChanged() {
  window.dispatchEvent(new CustomEvent(STORE_EVENT));
}

export function formatNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Read-only: return all lots */
export function listLots() {
  try {
    const raw = localStorage.getItem(LOTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** Read-only: look up one lot by lotNumber */
export function getLot(lotNumber) {
  const target = String(lotNumber || "").trim();
  return listLots().find((l) => String(l.lotNumber).trim() === target) || null;
}

export function getTickets() {
  try {
    const raw = localStorage.getItem(TICKETS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getTicketsForLot(lotNumber) {
  const target = String(lotNumber || "").trim();
  return getTickets().filter((t) => String(t.lotNumber).trim() === target);
}

/**
 * Only farmer-side write: create a ticket after explicit user confirmation.
 */
export function createTicket({
  lotNumber,
  commodity,
  issueType,
  isDispute = true,
  farmerSaid = "",
  recordedDetails = ""
}) {
  const counterKey = isDispute ? DISPUTE_COUNTER_KEY : QUERY_COUNTER_KEY;
  const defaultBase = isDispute ? "16" : "100";
  const prefix = isDispute ? "D" : "Q";

  const current = parseInt(localStorage.getItem(counterKey) || defaultBase, 10);
  const next = current + 1;
  localStorage.setItem(counterKey, String(next));

  const ticket = {
    id: `${prefix}-${next}`,
    lotNumber: String(lotNumber).trim(),
    commodity: commodity || "unknown",
    issueType,
    farmerSaid: farmerSaid || "",
    recordedDetails: recordedDetails || "",
    status: "Open",
    clerkReply: "",
    createdAt: new Date().toLocaleString("en-IN")
  };

  const tickets = getTickets();
  tickets.unshift(ticket);
  localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(tickets));
  notifyStoreChanged();
  return ticket;
}

/**
 * Log low-confidence or failed farmer queries locally for clerk review.
 * Never touches mandivaani_lots.
 */
export function logLowConfidenceQuery({ text, predictedIntent, confidence }) {
  if (!isDebugUiEnabled()) return null;
  const clean = String(text || "").trim();
  if (!clean) return null;

  let logs = [];
  try {
    const raw = localStorage.getItem(QUERY_LOGS_KEY);
    logs = raw ? JSON.parse(raw) : [];
  } catch {
    logs = [];
  }

  // Avoid duplicate consecutive/identical entries
  const existing = logs.find((item) => item.text.toLowerCase() === clean.toLowerCase());
  if (existing) return existing;

  const entry = {
    id: `QL-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    text: clean,
    predictedIntent: predictedIntent || "status",
    confidence: Number(confidence || 0),
    attachedIntent: null,
    createdAt: new Date().toLocaleString("en-IN")
  };

  logs.unshift(entry);
  localStorage.setItem(QUERY_LOGS_KEY, JSON.stringify(logs.slice(0, 100)));
  notifyStoreChanged();
  return entry;
}
