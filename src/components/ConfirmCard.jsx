import React from "react";
import { useI18n } from "../i18n/useI18n.js";

/**
 * Confirmation area: Yes/No buttons, field-correction buttons,
 * dispute-subtype buttons, raise-query button, and call-clerk button.
 * All button labels now come from the central i18n strings.
 */
export default function ConfirmCard({
  step,
  parsed,
  onYes,
  onNo,
  onSelectDisputeType,
  onRaiseQuery,
  onRaiseMismatchTicket,
  onCallClerk
}) {
  const { t } = useI18n();

  return (
    <div className="confirm-area">
      {(step === "CONFIRM" ||
        step === "CONFIRM_MISMATCH" ||
        step === "CONFIRM_INTENT" ||
        step === "DISPUTE_CONFIRM") && (
        <>
          {parsed && parsed.lotNumber && (
            <div className="parsed-pills" aria-label={t("stepConfirm")}>
              <span className="parsed-pill">{t("lotLabel", { lot: parsed.lotNumber })}</span>
              {parsed.commodity && (
                <span className="parsed-pill">
                  {t(`commodity${parsed.commodity.charAt(0).toUpperCase()}${parsed.commodity.slice(1)}`)}
                </span>
              )}
              {parsed.bags !== null && (
                <span className="parsed-pill">{t("bagsLabel", { bags: parsed.bags })}</span>
              )}
            </div>
          )}

          <div className="confirm-stack">
            <button type="button" className="btn btn-yes" onClick={onYes}>
              <svg
                className="btn-svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>{t("yes")}</span>
            </button>
            <button type="button" className="btn btn-no" onClick={onNo}>
              <svg
                className="btn-svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              <span>{t("no")}</span>
            </button>
          </div>

          {step === "CONFIRM_MISMATCH" && onRaiseMismatchTicket && (
            <div className="confirm-stack">
              <button
                type="button"
                className="btn btn-primary btn-tall"
                onClick={onRaiseMismatchTicket}
              >
                {t("raiseMismatchTicket")}
              </button>
            </div>
          )}
        </>
      )}

      {step === "DISPUTE_SUBTYPE" && (
        <div className="action-row">
          <button
            type="button"
            className="btn btn-primary btn-tall"
            onClick={() => onSelectDisputeType("Weight")}
          >
            {t("disputeWeight")}
          </button>
          <button
            type="button"
            className="btn btn-primary btn-tall"
            onClick={() => onSelectDisputeType("Rate")}
          >
            {t("disputeRate")}
          </button>
          <button
            type="button"
            className="btn btn-primary btn-tall"
            onClick={() => onSelectDisputeType("Payment")}
          >
            {t("disputePayment")}
          </button>
        </div>
      )}

      {step === "MISSING_DATA_OFFER" && (
        <div className="confirm-stack">
          <button type="button" className="btn btn-primary btn-tall" onClick={onRaiseQuery}>
            {t("raiseQuery")}
          </button>
        </div>
      )}

      {onCallClerk && (
        <div className="action-row">
          <button type="button" className="btn btn-call" onClick={onCallClerk}>
            <svg
              className="btn-svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <span>{t("callClerk")}</span>
          </button>
        </div>
      )}
    </div>
  );
}
