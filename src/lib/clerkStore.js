/* ============================================================================
 * Clerk Write Store (Clerk Page Only)
 * ---------------------------------------------------------------------------
 * Contains lot write operations (saveLot, deleteLot, resetData) and ticket
 * resolution. Must NEVER be imported by the Farmer page or its components.
 * ============================================================================ */

import {
  DISPUTE_COUNTER_KEY,
  LOTS_STORAGE_KEY,
  QUERY_COUNTER_KEY,
  STORE_EVENT,
  TICKETS_STORAGE_KEY,
  formatNow,
  getLot,
  getTickets,
  listLots,
  notifyStoreChanged
} from "./store.js";

export { STORE_EVENT, getLot, getTickets, listLots };

export function saveLot(lotRecord) {
  const lots = listLots();
  const target = String(lotRecord.lotNumber).trim();
  const record = {
    lotNumber: target,
    commodity: lotRecord.commodity,
    bags: Number(lotRecord.bags),
    weighmentStatus: lotRecord.weighmentStatus || "",
    paymentStatus: lotRecord.paymentStatus || "",
    expectedPaymentDate: (lotRecord.expectedPaymentDate || "").trim(),
    clerkNote: (lotRecord.clerkNote || "").trim(),
    lastUpdated: formatNow()
  };

  const idx = lots.findIndex((l) => String(l.lotNumber).trim() === target);
  if (idx >= 0) {
    lots[idx] = record;
  } else {
    lots.unshift(record);
  }

  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lots));
  notifyStoreChanged();
  return record;
}

export function deleteLot(lotNumber) {
  const target = String(lotNumber || "").trim();
  const nextLots = listLots().filter((l) => String(l.lotNumber).trim() !== target);
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(nextLots));
  notifyStoreChanged();
  return nextLots;
}

export async function resetData(clearTickets = true) {
  const response = await fetch("/lots.json");
  if (!response.ok) {
    throw new Error("Could not load /lots.json");
  }
  const sampleLots = await response.json();
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(sampleLots));

  if (clearTickets) {
    localStorage.removeItem(TICKETS_STORAGE_KEY);
    localStorage.removeItem(DISPUTE_COUNTER_KEY);
    localStorage.removeItem(QUERY_COUNTER_KEY);
  }

  notifyStoreChanged();
  return sampleLots;
}

export function resolveTicket(ticketId, clerkReply = "") {
  const tickets = getTickets().map((t) => {
    if (t.id === ticketId) {
      return {
        ...t,
        status: "Resolved",
        clerkReply: clerkReply.trim()
      };
    }
    return t;
  });

  localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(tickets));
  notifyStoreChanged();
  return tickets;
}
