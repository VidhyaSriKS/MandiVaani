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
  QUERY_LOGS_KEY,
  STORE_EVENT,
  TICKETS_STORAGE_KEY,
  formatNow,
  getLot,
  getTickets,
  listLots,
  notifyStoreChanged
} from "./store.js";
import { LEARNED_EXAMPLES_KEY, reloadIntentMatcher } from "./intentMatcher.js";

export { STORE_EVENT, getLot, getTickets, listLots };

const LAST_LOT_SNAPSHOT_KEY = "mandivaani_last_lot_snapshot";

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
  const previousLot = idx >= 0 ? { ...lots[idx] } : null;
  try {
    localStorage.setItem(
      LAST_LOT_SNAPSHOT_KEY,
      JSON.stringify({ lotNumber: target, previousLot })
    );
  } catch {
    // ignore
  }

  if (idx >= 0) {
    lots[idx] = record;
  } else {
    lots.unshift(record);
  }

  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(lots));
  notifyStoreChanged();
  return record;
}

export function hasUndoSnapshot() {
  try {
    return Boolean(localStorage.getItem(LAST_LOT_SNAPSHOT_KEY));
  } catch {
    return false;
  }
}

export function undoLastLotChange() {
  let raw = null;
  try {
    raw = localStorage.getItem(LAST_LOT_SNAPSHOT_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;

  const snap = JSON.parse(raw);
  const lots = listLots();
  let nextLots;

  if (snap.previousLot) {
    const idx = lots.findIndex((l) => String(l.lotNumber).trim() === String(snap.lotNumber).trim());
    if (idx >= 0) {
      nextLots = [...lots];
      nextLots[idx] = snap.previousLot;
    } else {
      nextLots = [snap.previousLot, ...lots];
    }
  } else {
    nextLots = lots.filter((l) => String(l.lotNumber).trim() !== String(snap.lotNumber).trim());
  }

  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(nextLots));
  localStorage.removeItem(LAST_LOT_SNAPSHOT_KEY);
  notifyStoreChanged();
  return snap;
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
    localStorage.removeItem(QUERY_LOGS_KEY);
    localStorage.removeItem(LEARNED_EXAMPLES_KEY);
    reloadIntentMatcher();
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
        clerkReply: clerkReply.trim(),
        resolvedAt: formatNow()
      };
    }
    return t;
  });

  localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(tickets));
  notifyStoreChanged();
  return tickets;
}

export function reopenTicket(ticketId) {
  const tickets = getTickets().map((t) => {
    if (t.id === ticketId) {
      return {
        ...t,
        status: "Open",
        resolvedAt: ""
      };
    }
    return t;
  });

  localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(tickets));
  notifyStoreChanged();
  return tickets;
}

export function filterTickets(tickets, statusFilter = "All") {
  const list = tickets || [];
  if (statusFilter === "Open") return list.filter((t) => t.status === "Open");
  if (statusFilter === "Resolved") return list.filter((t) => t.status === "Resolved");
  return list;
}

export function getQueryLogs() {
  try {
    const raw = localStorage.getItem(QUERY_LOGS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getLearnedExamples() {
  try {
    const raw = localStorage.getItem(LEARNED_EXAMPLES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function attachQueryToIntent(logId, intent) {
  const logs = getQueryLogs();
  let attachedText = "";
  const updatedLogs = logs.map((item) => {
    if (item.id === logId) {
      attachedText = item.text;
      return { ...item, attachedIntent: intent };
    }
    return item;
  });

  if (attachedText) {
    const learned = getLearnedExamples();
    const already = learned.some(
      (ex) => ex.text.toLowerCase() === attachedText.toLowerCase() && ex.intent === intent
    );
    if (!already) {
      learned.push({ text: attachedText, intent });
      localStorage.setItem(LEARNED_EXAMPLES_KEY, JSON.stringify(learned));
    }
  }

  localStorage.setItem(QUERY_LOGS_KEY, JSON.stringify(updatedLogs));
  reloadIntentMatcher();
  notifyStoreChanged();
  return updatedLogs;
}
