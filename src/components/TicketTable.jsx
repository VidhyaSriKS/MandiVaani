import React, { useState } from "react";
import { filterTickets } from "../lib/clerkStore.js";

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

/**
 * Format stored locale timestamp into compact single-line "28 Nov, 3:16 pm".
 */
function formatShortCreated(raw) {
  if (!raw) return "-";
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    const day = parsed.getDate();
    const mon = SHORT_MONTHS[parsed.getMonth()];
    let hours = parsed.getHours();
    const mins = String(parsed.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "pm" : "am";
    hours = hours % 12 || 12;
    return `${day} ${mon}, ${hours}:${mins} ${ampm}`;
  }
  // Handle en-IN "DD/MM/YYYY, HH:MM:SS am/pm" strings
  const m = String(raw).match(/(\d{1,2})\/(\d{1,2})\/\d{2,4},?\s*(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)?/i);
  if (m) {
    const day = parseInt(m[1], 10);
    const monIdx = parseInt(m[2], 10) - 1;
    const mon = SHORT_MONTHS[monIdx] || "";
    const hh = parseInt(m[3], 10);
    const mm = m[4];
    const ap = (m[5] || (hh >= 12 ? "pm" : "am")).toLowerCase();
    const h12 = m[5] ? hh : hh % 12 || 12;
    return `${day} ${mon}, ${h12}:${mm} ${ap}`.trim();
  }
  return String(raw);
}

/**
 * Map stored issueType to a concise chip label.
 */
function formatIssueChip(issueType) {
  const s = String(issueType || "").trim();
  if (/dispute\s*-\s*weight/i.test(s)) return "Weight dispute";
  if (/dispute\s*-\s*payment/i.test(s)) return "Payment dispute";
  if (/dispute\s*-\s*rate/i.test(s)) return "Rate dispute";
  if (/details\s*mismatch/i.test(s)) return "Details mismatch";
  if (/missing\s*status/i.test(s)) return "Missing status";
  return s || "General";
}

export default function TicketTable({
  tickets,
  lots = [],
  statusFilter = "All",
  onResolve,
  onReopen
}) {
  const [replies, setReplies] = useState({});
  const [expandedId, setExpandedId] = useState(null);

  if (tickets.length === 0) {
    return <p className="empty-state">No farmer tickets yet.</p>;
  }

  const visibleTickets = filterTickets(tickets, statusFilter);
  if (visibleTickets.length === 0) {
    return (
      <p className="empty-state">
        No {statusFilter.toLowerCase()} tickets.
      </p>
    );
  }

  // Presentational sort only: Open before Resolved, preserving newest-first order
  const sortedTickets = [...visibleTickets].sort((a, b) => {
    if (a.status === b.status) return 0;
    return a.status === "Open" ? -1 : 1;
  });

  const lotMap = new Map(lots.map((l) => [String(l.lotNumber).trim(), l]));

  return (
    <div className="table-wrap ticket-table-wrap">
      <table className="ticket-table">
        <thead>
          <tr>
            <th>Ticket</th>
            <th>Created</th>
            <th>Lot</th>
            <th>Issue</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedTickets.map((ticket) => {
            const resolved = ticket.status === "Resolved";
            const expanded = expandedId === ticket.id;
            const lot = lotMap.get(String(ticket.lotNumber).trim());

            return (
              <React.Fragment key={ticket.id}>
                <tr className="ticket-row">
                  <td className="ticket-cell-id" data-label="Ticket">
                    <strong>{ticket.id}</strong>
                  </td>
                  <td className="ticket-cell-created" data-label="Created">
                    {formatShortCreated(ticket.createdAt)}
                  </td>
                  <td className="ticket-cell-lot" data-label="Lot">
                    Lot {ticket.lotNumber} &middot; {ticket.commodity}
                  </td>
                  <td className="ticket-cell-issue" data-label="Issue">
                    <span className="issue-chip">{formatIssueChip(ticket.issueType)}</span>
                    {ticket.clerkReply && (
                      <div className="ticket-reply-preview">
                        Reply: {ticket.clerkReply}
                      </div>
                    )}
                    {ticket.farmerSaid && (
                      <div className="ticket-meta">Farmer said: {ticket.farmerSaid}</div>
                    )}
                    {ticket.recordedDetails && (
                      <div className="ticket-meta">Record: {ticket.recordedDetails}</div>
                    )}
                  </td>
                  <td className="ticket-cell-status" data-label="Status">
                    <span className={`badge ${resolved ? "badge-resolved" : "badge-open"}`}>
                      {ticket.status}
                    </span>
                  </td>
                  <td className="ticket-cell-actions" data-label="Actions">
                    {resolved ? (
                      <div className="ticket-actions-row">
                        {onReopen && (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => onReopen(ticket.id)}
                          >
                            Reopen
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-tertiary"
                          aria-expanded={expanded}
                          onClick={() => setExpandedId(expanded ? null : ticket.id)}
                        >
                          {expanded ? "Hide" : "Details"}
                        </button>
                      </div>
                    ) : (
                      <div className="ticket-actions-row">
                        <input
                          type="text"
                          className="ticket-reply-input"
                          placeholder="Optional reply..."
                          aria-label={`Reply for ${ticket.id}`}
                          value={replies[ticket.id] || ""}
                          onChange={(e) =>
                            setReplies((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => onResolve(ticket.id, replies[ticket.id] || "")}
                        >
                          Mark Resolved
                        </button>
                        <button
                          type="button"
                          className="btn btn-tertiary"
                          aria-expanded={expanded}
                          onClick={() => setExpandedId(expanded ? null : ticket.id)}
                        >
                          {expanded ? "Hide" : "Details"}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
                {expanded && (
                  <tr className="ticket-details-row">
                    <td colSpan={6}>
                      <div className="ticket-details-grid">
                        <span>
                          <strong>Issue:</strong> {ticket.issueType}
                        </span>
                        <span>
                          <strong>Created:</strong> {ticket.createdAt}
                        </span>
                        {ticket.resolvedAt && (
                          <span>
                            <strong>Resolved:</strong> {ticket.resolvedAt}
                          </span>
                        )}
                        <span>
                          <strong>Reply:</strong> {ticket.clerkReply || "-"}
                        </span>
                        <span>
                          <strong>Current Lot:</strong>{" "}
                          {lot
                            ? `Lot ${lot.lotNumber} — ${lot.commodity}, ${lot.bags} bags, weighment ${lot.weighmentStatus || "Empty"}, payment ${lot.paymentStatus || "Empty"}`
                            : "Not found"}
                        </span>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
