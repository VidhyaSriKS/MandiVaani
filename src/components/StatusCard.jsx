import React from "react";
import { useI18n } from "../i18n/useI18n.js";

function StatusGlyph({ color }) {
  if (color === "green") {
    return (
      <svg className="status-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    );
  }
  if (color === "red") {
    return (
      <svg className="status-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
    );
  }
  return (
    <svg className="status-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15 14" />
    </svg>
  );
}

/**
 * Status card showing lot lookup results, 2-step Weighed -> Paid progress,
 * and separate Clerk note line.
 */
export default function StatusCard({ statusInfo, onSpeakClerkNote }) {
  const { t } = useI18n();

  if (!statusInfo) return null;

  const {
    color,
    badge,
    summary,
    lot,
    commodity,
    bags,
    statusText,
    ticketNote,
    clerkNote,
    weighmentDone,
    paymentPaid
  } = statusInfo;

  return (
    <section className={`status-card status-${color} animate-in`} aria-live="polite">
      <div className="status-header">
        <div className="status-badge">
          <span className="status-dot" aria-hidden="true" />
          <StatusGlyph color={color} />
          <span>{badge}</span>
        </div>
        <div className="traffic-dots" aria-hidden="true">
          <span className="dot dot-green" />
          <span className="dot dot-amber" />
          <span className="dot dot-red" />
        </div>
      </div>

      <p className="big-text">{summary}</p>

      {(weighmentDone !== undefined || paymentPaid !== undefined) && (
        <div className="lot-progress" aria-hidden="true">
          <span className={`lot-progress-step ${weighmentDone ? "done" : ""}`}>
            {weighmentDone ? "✓" : "○"} {t("statusWeighmentDone")}
          </span>
          <span className={`lot-progress-line ${weighmentDone ? "done" : ""}`} />
          <span className={`lot-progress-step ${paymentPaid ? "done" : ""}`}>
            {paymentPaid ? "✓" : "○"} {t("statusPaymentPaid")}
          </span>
        </div>
      )}

      {clerkNote && (
        <div className="clerk-note-row" data-testid="clerk-note-line">
          <span>
            <strong>{t("clerkNoteLabel")}</strong> {clerkNote}
          </span>
          {onSpeakClerkNote && (
            <button
              type="button"
              className="btn btn-note-hear"
              onClick={() => onSpeakClerkNote(clerkNote)}
            >
              {t("hearClerkNote")}
            </button>
          )}
        </div>
      )}
      {ticketNote && <p className="ticket-update-note">{ticketNote}</p>}

      <div className="status-grid">
        <div className="status-item">
          <div className="status-item-label">{t("statusLot")}</div>
          <div className="status-item-value">{lot}</div>
        </div>
        <div className="status-item">
          <div className="status-item-label">{t("statusCommodity")}</div>
          <div className="status-item-value">{commodity}</div>
        </div>
        <div className="status-item">
          <div className="status-item-label">{t("statusBags")}</div>
          <div className="status-item-value">{bags}</div>
        </div>
        <div className="status-item">
          <div className="status-item-label">{t("statusStatus")}</div>
          <div className="status-item-value">{statusText}</div>
        </div>
      </div>
    </section>
  );
}
