import React, { useState } from "react";

export default function TicketTable({ tickets, onResolve }) {
  const [replies, setReplies] = useState({});

  if (tickets.length === 0) {
    return <p className="empty-state">No farmer tickets yet.</p>;
  }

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
          {tickets.map((ticket) => {
            const resolved = ticket.status === "Resolved";
            return (
              <tr key={ticket.id}>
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
                  <span className={`badge ${resolved ? "badge-resolved" : "badge-open"}`}>
                    {ticket.status}
                  </span>
                </td>
                <td>
                  {resolved ? (
                    <span>{ticket.clerkReply || "Resolved (no reply)"}</span>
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
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
