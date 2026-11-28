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
