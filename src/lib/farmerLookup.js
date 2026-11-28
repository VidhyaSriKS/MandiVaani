/* ============================================================================
 * Pure Farmer Query Evaluator
 * ---------------------------------------------------------------------------
 * Looks up by lot number only and treats any commodity/bag count spoken by
 * the farmer as an optional cross-check against the stored record.
 * Never mutates the lot record.
 * ============================================================================ */

export function evaluateFarmerQuery(extracted, lot) {
  if (!lot) {
    return { status: "NOT_FOUND" };
  }

  const commodityMismatch = Boolean(
    extracted.commodity && extracted.commodity !== lot.commodity
  );
  const bagsMismatch = Boolean(
    extracted.bags !== null &&
      extracted.bags !== undefined &&
      Number(extracted.bags) !== Number(lot.bags)
  );

  if (commodityMismatch || bagsMismatch) {
    return {
      status: "MISMATCH",
      lot,
      commodityMismatch,
      bagsMismatch,
      farmerSaid: {
        commodity: extracted.commodity || null,
        bags: extracted.bags !== null && extracted.bags !== undefined ? extracted.bags : null
      },
      recorded: {
        commodity: lot.commodity,
        bags: lot.bags
      }
    };
  }

  if (extracted.issueType === "dispute") {
    return { status: "DISPUTE", lot };
  }

  if (!lot.weighmentStatus || !lot.paymentStatus) {
    return { status: "MISSING_DATA", lot };
  }

  return { status: "FOUND", lot };
}

/**
 * Read-only search over stored lots using extracted slot filters
 * (commodity, bags, weighmentStatus, paymentStatus) when lotNumber is absent.
 */
export function searchLotsByFilters(slots, allLots) {
  if (!slots) return { mode: "none", filters: {}, matches: [] };

  const filters = {};
  if (slots.commodity) filters.commodity = slots.commodity;
  if (slots.bags !== null && slots.bags !== undefined) filters.bags = Number(slots.bags);

  if (slots.statusWord === "paid") {
    filters.paymentStatus = "Paid";
  } else if (slots.statusWord === "done") {
    filters.weighmentStatus = "Done";
  } else if (slots.statusWord === "pending") {
    if (slots.issueType === "payment_status") filters.paymentStatus = "Pending";
    else if (slots.issueType === "weighment_pending") filters.weighmentStatus = "Pending";
    else filters.anyPending = true;
  }

  if (Object.keys(filters).length === 0) {
    return { mode: "none", filters: {}, matches: [] };
  }

  const matches = (allLots || []).filter((lot) => {
    if (filters.commodity && lot.commodity !== filters.commodity) return false;
    if (filters.bags !== undefined && Number(lot.bags) !== filters.bags) return false;
    if (filters.weighmentStatus && lot.weighmentStatus !== filters.weighmentStatus) return false;
    if (filters.paymentStatus && lot.paymentStatus !== filters.paymentStatus) return false;
    if (
      filters.anyPending &&
      lot.weighmentStatus !== "Pending" &&
      lot.paymentStatus !== "Pending"
    ) {
      return false;
    }
    return true;
  });

  return { mode: "search", filters, matches };
}
