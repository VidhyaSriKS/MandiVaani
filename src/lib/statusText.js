/* ============================================================================
 * Dynamic Status Sentence Builder
 * ---------------------------------------------------------------------------
 * Generates ONE short sentence strictly from a lot's current fields and active
 * language (ta-IN, hi-IN, en-IN). Never invents dates or payment amounts.
 *
 * formatExpectedDate(dateISO, now, language) is the ONLY source of date
 * wording for both the status card and spoken replies.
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

/**
 * Parse an ISO YYYY-MM-DD date string into local midnight Date, or null.
 */
function parseLocalIsoDate(isoDate) {
  const m = String(isoDate || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const year = parseInt(m[1], 10);
  const monthIdx = parseInt(m[2], 10) - 1;
  const day = parseInt(m[3], 10);
  const d = new Date(year, monthIdx, day);
  if (d.getFullYear() !== year || d.getMonth() !== monthIdx || d.getDate() !== day) {
    return null;
  }
  return d;
}

/**
 * Format an ISO YYYY-MM-DD date as "28 November" (or Tamil/Hindi equivalent).
 */
export function formatHumanDate(isoDate, lang = "en-IN") {
  const d = parseLocalIsoDate(isoDate);
  if (!d) return String(isoDate || "");
  const short = toShort(lang);
  const monthList = strings.months[short] || strings.months.en;
  const monthName = monthList[d.getMonth()] || "";
  return `${d.getDate()} ${monthName}`.trim();
}

/**
 * Single source of date wording for status cards and spoken replies.
 * Returns exactly one phrase:
 *   "today", "tomorrow", "yesterday", "was expected on <date>", or "<day> <Month>".
 * Returns "" if dateISO is empty.
 */
export function formatExpectedDate(dateISO, now = new Date(), language = "en-IN") {
  if (!dateISO || !String(dateISO).trim()) return "";
  const short = toShort(language);
  const target = parseLocalIsoDate(dateISO);
  if (!target) return String(dateISO).trim();

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);

  if (diffDays === 0) {
    return strings.dateToday[short] || strings.dateToday.en;
  }
  if (diffDays === 1) {
    return strings.dateTomorrow[short] || strings.dateTomorrow.en;
  }
  if (diffDays === -1) {
    return strings.dateYesterday[short] || strings.dateYesterday.en;
  }

  const humanDate = formatHumanDate(dateISO, language);

  if (diffDays < -1) {
    return interp(strings.statusWasExpectedDate[short] || strings.statusWasExpectedDate.en, {
      date: humanDate
    }).replace(/^,\s*/, "");
  }

  return humanDate;
}

function buildDateClause(dateISO, now, language) {
  const phrase = formatExpectedDate(dateISO, now, language);
  if (!phrase) return "";
  const short = toShort(language);
  const target = parseLocalIsoDate(dateISO);
  if (!target) {
    return interp(strings.statusExpectedDate[short] || strings.statusExpectedDate.en, {
      date: phrase
    });
  }

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);

  if (diffDays === 0 || diffDays === 1 || diffDays === -1) {
    return interp(strings.statusExpectedRelative[short] || strings.statusExpectedRelative.en, {
      when: phrase
    });
  }
  if (diffDays < -1) {
    return `, ${phrase}`;
  }
  return interp(strings.statusExpectedDate[short] || strings.statusExpectedDate.en, {
    date: phrase
  });
}

export function buildStatusSentence(lot, lang = "en-IN", now = new Date()) {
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
      ? buildDateClause(lot.expectedPaymentDate, now, lang)
      : "";

  return interp(strings.statusSentence[short] || strings.statusSentence.en, {
    lot: lot.lotNumber,
    bags: lot.bags,
    commodity: comm,
    weighment: wText,
    payment: pText,
    date: datePart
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
