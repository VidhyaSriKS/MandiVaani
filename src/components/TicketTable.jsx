import React, { useState } from "react";
import { filterTickets } from "../lib/clerkStore.js";

export default function TicketTable({
  tickets,
  lots = [],
  statusFilter = "All",
  onFilterStatus,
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

  const lotMap = new Map(lots.map((l) => [String(l.lotNumber).trim(), l]));

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Ticket ID</th>
            <th>Created</th>
            <th>Lot</th>
            <th>Commodity</th>
            <th>Issue Type</th>
            <th>Status</th>
            <th>Reply &amp; Action</th>
          </tr>
        </thead>
        <tbody>
          {visibleTickets.map((ticket) => {
            const resolved = ticket.status === "Resolved";
            const expanded = expandedId === ticket.id;
            const lot = lotMap.get(String(ticket.lotNumber).trim());

            return (
              <React.Fragment key={ticket.id}>
                <tr>
                  <td>
                    <strong>{ticket.id}</strong>
                  </td>
                  <td>{ticket.createdAt}</td>
                  <td>
                    <strong>{ticket.lotNumber}</strong>
                  </td>
                  <td>{ticket.commodity}</td>
                  <td>
                    <div>{ticket.issueType}</div>
                    {ticket.farmerSaid && (
                      <div className="ticket-meta">Farmer said: {ticket.farmerSaid}</div>
                    )}
                    {ticket.recordedDetails && (
                      <div className="ticket-meta">Record: {ticket.recordedDetails}</div>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`badge badge-btn ${resolved ? "badge-resolved" : "badge-open"}`}
                      title={`Filter by ${ticket.status}`}
                      onClick={() => onFilterStatus && onFilterStatus(ticket.status)}
                    >
                      {ticket.status}
                    </button>
                  </td>
                  <td>
                    {resolved ? (
                      <div className="reply-inline">
                        <span>{ticket.clerkReply || "Resolved (no reply)"}</span>
                        {onReopen && (
                          <button
                            type="button"
                            className="btn"
                            onClick={() => onReopen(ticket.id)}
                          >
                            Reopen
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn"
                          onClick={() => setExpandedId(expanded ? null : ticket.id)}
                        >
                          {expanded ? "Hide" : "Details"}
                        </button>
                      </div>
                    ) : (
                      <div className="reply-inline">
                        <input
                          type="text"
                          placeholder="Optional reply..."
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
                          className="btn"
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
                    <td colSpan={7}>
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
