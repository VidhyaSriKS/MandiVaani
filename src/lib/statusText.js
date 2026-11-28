/* ============================================================================
 * Dynamic Status Sentence Builder
 * ---------------------------------------------------------------------------
 * Generates ONE short sentence strictly from a lot's current fields and active
 * language (ta-IN, hi-IN, en-IN). Never invents dates or payment amounts.
 *
 * Uses the central i18n strings for sentence templates so Tamil/Hindi text is
 * never built by concatenating English fragments.
 * ============================================================================ */

import strings from "../i18n/strings.js";

/** Short language key from BCP-47 code */
function toShort(lang) {
  return (lang || "en-IN").split("-")[0].toLowerCase();
}

/** Simple template interpolation: replace {key} with params[key] */
function interp(template, params) {
  let result = template;
  for (const [k, v] of Object.entries(params)) {
    result = result.replaceAll(`{${k}}`, v ?? "");
  }
  return result;
}

/** Commodity label in the target language */
function commodityLabel(commodity, lang) {
  const short = toShort(lang);
  const key = `commodity${commodity.charAt(0).toUpperCase()}${commodity.slice(1)}`;
  const entry = strings[key];
  if (entry && entry[short]) return entry[short];
  return commodity;
}

export function buildStatusSentence(lot, lang = "en-IN") {
  if (!lot) return "";
  const short = toShort(lang);

  // Missing weighment or payment status must never be guessed
  if (!lot.weighmentStatus || !lot.paymentStatus) {
    return strings.statusNotUpdated[short] || strings.statusNotUpdated.en;
  }

  const comm = commodityLabel(lot.commodity, lang);

  const wText = lot.weighmentStatus === "Done"
    ? (strings.statusWeighmentDone[short] || strings.statusWeighmentDone.en)
    : (strings.statusWeighmentPending[short] || strings.statusWeighmentPending.en);

  const pText = lot.paymentStatus === "Paid"
    ? (strings.statusPaymentPaid[short] || strings.statusPaymentPaid.en)
    : (strings.statusPaymentPending[short] || strings.statusPaymentPending.en);

  const datePart =
    lot.paymentStatus === "Pending" && lot.expectedPaymentDate
      ? interp(strings.statusExpectedDate[short] || strings.statusExpectedDate.en, { date: lot.expectedPaymentDate })
      : "";

  const notePart = lot.clerkNote ? ` (${lot.clerkNote})` : "";

  return interp(strings.statusSentence[short] || strings.statusSentence.en, {
    lot: lot.lotNumber,
    bags: lot.bags,
    commodity: comm,
    weighment: wText,
    payment: pText,
    date: datePart,
    note: notePart
  });
}

export function buildTicketUpdateText(tickets, lang = "en-IN") {
  if (!tickets || tickets.length === 0) return "";
  const short = toShort(lang);

  const relevant = tickets.filter(
    (t) => t.status === "Resolved" || (t.clerkReply && t.clerkReply.trim())
  );
  if (relevant.length === 0) return "";

  const latest = relevant[0];

  if (latest.status === "Resolved" && latest.clerkReply) {
    return interp(
      strings.ticketResolvedWithReply[short] || strings.ticketResolvedWithReply.en,
      { id: latest.id, reply: latest.clerkReply }
    );
  }
  if (latest.status === "Resolved") {
    return interp(
      strings.ticketResolved[short] || strings.ticketResolved.en,
      { id: latest.id }
    );
  }
  return interp(
    strings.ticketReply[short] || strings.ticketReply.en,
    { id: latest.id, reply: latest.clerkReply }
  );
}
