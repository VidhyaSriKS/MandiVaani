import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import LotForm from "../components/LotForm.jsx";
import TicketTable from "../components/TicketTable.jsx";
import { INTENTS } from "../config/examples.js";
import { isDebugUiEnabled } from "../config/featureFlags.js";
import { useSpeech } from "../hooks/useSpeech.js";
import { bootstrapSampleLots } from "../lib/bootstrap.js";
import {
  STATUS_MESSAGE_TIMEOUT_MS,
  buildClerkDraft,
  createClearedVoiceUi,
  evaluateClerkVoiceTarget,
  hasActiveVoiceMessage,
  parseClerkLotUtterance,
  validateLotDraft
} from "../lib/clerkVoice.js";
import {
  STORE_EVENT,
  attachQueryToIntent,
  getLot,
  listLots as getLots,
  getQueryLogs,
  getTickets,
  hasUndoSnapshot,
  reopenTicket,
  resetData as resetSampleData,
  resolveTicket,
  saveLot,
  undoLastLotChange
} from "../lib/clerkStore.js";

const DEMO_PIN = "1234";
const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_MS = 30000;

export default function Clerk() {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem("mandivaani_clerk_auth") === "1"
  );
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(() => {
    const raw = Number(sessionStorage.getItem("mandivaani_clerk_lock_until") || 0);
    return raw > Date.now() ? raw : 0;
  });
  const [secondsLeft, setSecondsLeft] = useState(() => {
    const raw = Number(sessionStorage.getItem("mandivaani_clerk_lock_until") || 0);
    return raw > Date.now() ? Math.ceil((raw - Date.now()) / 1000) : 0;
  });
  const [activeTab, setActiveTab] = useState("lots");
  const [ticketFilter, setTicketFilter] = useState("All");
  const [lots, setLots] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [queryLogs, setQueryLogs] = useState([]);
  const [logIntents, setLogIntents] = useState({});
  const [editingLot, setEditingLot] = useState(null);
  const [voiceUi, setVoiceUi] = useState(createClearedVoiceUi);
  const [canUndo, setCanUndo] = useState(() => hasUndoSnapshot());
  const [lotFormError, setLotFormError] = useState("");
  const [lotSearch, setLotSearch] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const formSectionRef = useRef(null);
  const speech = useSpeech("en-IN");

  const resetVoiceUi = () => {
    setVoiceUi(createClearedVoiceUi());
  };

  useEffect(() => {
    if (!statusMessage) return undefined;
    const id = setTimeout(() => {
      setStatusMessage("");
    }, STATUS_MESSAGE_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [statusMessage]);

  const refreshData = () => {
    setLots(getLots());
    setTickets(getTickets());
    setQueryLogs(getQueryLogs());
    setCanUndo(hasUndoSnapshot());
  };

  useEffect(() => {
    bootstrapSampleLots()
      .then(() => refreshData())
      .catch((err) => console.error(err));

    const handleSync = () => refreshData();
    window.addEventListener("storage", handleSync);
    window.addEventListener(STORE_EVENT, handleSync);
    const timer = setInterval(refreshData, 3000);

    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener(STORE_EVENT, handleSync);
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!lockedUntil) {
      setSecondsLeft(0);
      return undefined;
    }
    const updateCountdown = () => {
      const remaining = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        setLockedUntil(0);
        setSecondsLeft(0);
        setPinError("");
        sessionStorage.removeItem("mandivaani_clerk_lock_until");
      } else {
        setSecondsLeft(remaining);
      }
    };
    updateCountdown();
    const id = setInterval(updateCountdown, 500);
    return () => clearInterval(id);
  }, [lockedUntil]);

  const handlePinSubmit = (e) => {
    e.preventDefault();
    if (lockedUntil && lockedUntil > Date.now()) {
      return;
    }
    if (pinInput.trim() === DEMO_PIN) {
      sessionStorage.setItem("mandivaani_clerk_auth", "1");
      sessionStorage.removeItem("mandivaani_clerk_lock_until");
      setUnlocked(true);
      setWrongAttempts(0);
      setLockedUntil(0);
      setPinError("");
    } else {
      const nextAttempts = wrongAttempts + 1;
      setPinInput("");
      if (nextAttempts >= MAX_PIN_ATTEMPTS) {
        const until = Date.now() + LOCKOUT_MS;
        sessionStorage.setItem("mandivaani_clerk_lock_until", String(until));
        setWrongAttempts(0);
        setLockedUntil(until);
        setSecondsLeft(Math.ceil(LOCKOUT_MS / 1000));
        setPinError("Incorrect PIN");
      } else {
        setWrongAttempts(nextAttempts);
        setPinError("Incorrect PIN");
      }
    }
  };

  const handleEditLot = (lot) => {
    setLotFormError("");
    setStatusMessage("");
    resetVoiceUi();
    setEditingLot({ ...lot });
    formSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSaveLot = (formValues) => {
    if (voiceUi.draft && voiceUi.draft.requiresSecondConfirm && !voiceUi.confirmArmed) {
      setVoiceUi((prev) => ({ ...prev, confirmArmed: true }));
      setLotFormError("Please click Save Lot again to confirm the highlighted change.");
      return false;
    }

    const check = validateLotDraft(formValues, {
      isNew: !editingLot,
      existingLots: lots
    });
    if (!check.valid) {
      setLotFormError(check.error);
      return false;
    }
    setLotFormError("");
    const saved = saveLot(check.normalizedLot);
    setEditingLot(null);
    resetVoiceUi();
    setStatusMessage(`Saved Lot ${saved.lotNumber}.`);
    refreshData();
    return true;
  };

  const applyVoiceDraftToTarget = (parsed, targetLot, spokenText) => {
    const result = buildClerkDraft(parsed, targetLot);
    setLotFormError("");
    setEditingLot(targetLot ? { ...targetLot } : null);
    setVoiceUi({
      ...createClearedVoiceUi(),
      heardText: spokenText,
      feedbackType: "info",
      feedbackText: `Heard: "${spokenText}"`,
      draft: {
        ...result,
        spokenText
      }
    });
    speech.speak(result.readbackText, result.readbackText);
  };

  const handleUndoLastChange = () => {
    const undone = undoLastLotChange();
    if (!undone) return;
    setEditingLot(null);
    resetVoiceUi();
    setLotFormError("");
    setStatusMessage(`Saved — Undid last change for Lot ${undone.lotNumber}.`);
    refreshData();
  };

  const formatVoiceError = (code) => {
    const debugSuffix = isDebugUiEnabled() && code ? ` (${code})` : "";
    if (code === "not-allowed") {
      return `Microphone permission is blocked. Allow microphone access in your browser.${debugSuffix}`;
    }
    if (code === "network") {
      return `Speech recognition needs an internet connection. Check your connection or type below.${debugSuffix}`;
    }
    if (code === "unsupported") {
      return `Voice input is not supported in this browser. Please type the lot details below.${debugSuffix}`;
    }
    return `No speech detected — please try again or type below.${debugSuffix}`;
  };

  const startClerkListening = () => {
    setStatusMessage("");
    setLotFormError("");
    setVoiceUi({
      ...createClearedVoiceUi(),
      feedbackType: "info",
      feedbackText: "Listening... speak all lot details, then pause or tap again to finish."
    });
    speech.startListening({
      continuous: true,
      timeoutMs: 12000,
      pauseAfterSpeechMs: 2500,
      onTranscript: (text) => {
        setVoiceUi((prev) => ({
          ...prev,
          processing: true,
          heardText: text,
          feedbackType: "info",
          feedbackText: `Heard: "${text}"`
        }));
        try {
          const parsed = parseClerkLotUtterance(text);
          const targetEval = evaluateClerkVoiceTarget(parsed, editingLot, getLot);

          if (targetEval.status === "ASK_LOT_NUMBER") {
            setVoiceUi((prev) => ({
              ...prev,
              feedbackType: "error",
              feedbackText: targetEval.message
            }));
            speech.speak(targetEval.message, targetEval.message);
            return;
          }

          if (
            targetEval.status === "CONFIRM_APPLY_TO_OPEN" ||
            targetEval.status === "CONFIRM_OPEN_DIFFERENT" ||
            targetEval.status === "CONFIRM_UPDATE_EXISTING"
          ) {
            setVoiceUi((prev) => ({
              ...prev,
              pendingPrompt: {
                ...targetEval,
                parsed,
                spokenText: text
              }
            }));
            speech.speak(targetEval.message, targetEval.message, () => {
              if (targetEval.status === "CONFIRM_UPDATE_EXISTING") {
                speech.startListening({
                  onTranscript: (ans) => {
                    const lower = ans.toLowerCase();
                    if (/\b(update|yes|confirm)\b/.test(lower)) {
                      applyVoiceDraftToTarget(parsed, targetEval.existingLot, text);
                    } else if (/\b(different|another|other)\b/.test(lower)) {
                      setVoiceUi({
                        ...createClearedVoiceUi(),
                        heardText: text,
                        feedbackType: "info",
                        feedbackText: "Lot number cleared. Please speak or type another lot number.",
                        draft: {
                          ...buildClerkDraft({ ...parsed, lotNumber: "" }, null),
                          spokenText: text
                        }
                      });
                    } else if (/\b(cancel|no)\b/.test(lower)) {
                      resetVoiceUi();
                    }
                  },
                  onFailure: () => {}
                });
              }
            });
            return;
          }

          applyVoiceDraftToTarget(parsed, targetEval.existingLot || null, text);
        } finally {
          setVoiceUi((prev) => ({ ...prev, processing: false }));
        }
      },
      onFailure: (code) => {
        setVoiceUi((prev) => ({
          ...prev,
          processing: false,
          feedbackType: "error",
          feedbackText: formatVoiceError(code)
        }));
      }
    });
  };

  const handleSpeakLotDetails = () => {
    setStatusMessage("");
    if (!speech.recognitionSupported) {
      setVoiceUi((prev) => ({
        ...prev,
        feedbackType: "error",
        feedbackText: formatVoiceError("unsupported")
      }));
      return;
    }
    if (speech.isListening) {
      speech.stopListening();
      return;
    }
    if (voiceUi.draft) {
      setVoiceUi((prev) => ({ ...prev, confirmDiscardOpen: true }));
      return;
    }
    startClerkListening();
  };

  const handleResolveTicket = (ticketId, reply) => {
    resolveTicket(ticketId, reply);
    setStatusMessage(`Saved — Ticket ${ticketId} marked Resolved.`);
    refreshData();
  };

  const handleReopenTicket = (ticketId) => {
    reopenTicket(ticketId);
    setStatusMessage(`Saved — Ticket ${ticketId} reopened.`);
    refreshData();
  };

  const handleResetSample = async () => {
    if (!window.confirm("This will erase all lot edits and tickets. Continue?")) {
      return;
    }
    await resetSampleData(true);
    setEditingLot(null);
    resetVoiceUi();
    setStatusMessage("Reset to 10 sample lots and cleared tickets.");
    refreshData();
  };

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <h1 className="brand-title">MandiVaani — Clerk</h1>
          <span className="brand-sub">Lots &amp; Dispute Tickets</span>
        </div>
        <div className="topbar-controls">
          <Link to="/" className="nav-link">
            Farmer View
          </Link>
        </div>
      </header>

      <main className="clerk-container">
        {!unlocked ? (
          <section className="card pin-card" aria-label="Clerk PIN Gate">
            <div className="card-label">Clerk Access</div>
            <p className="pin-note">Enter clerk PIN</p>
            <form className="pin-form" onSubmit={handlePinSubmit}>
              <input
                type="password"
                inputMode="numeric"
                className="text-input"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter clerk PIN"
                aria-label="Clerk PIN"
                disabled={secondsLeft > 0}
              />
              <button
                type="submit"
                className="btn btn-primary btn-tall"
                disabled={secondsLeft > 0}
              >
                Unlock
              </button>
            </form>
            {(pinError || secondsLeft > 0) && (
              <p className="error-text">
                {secondsLeft > 0
                  ? `Incorrect PIN. Too many wrong attempts — try again in ${secondsLeft}s.`
                  : pinError}
              </p>
            )}
          </section>
        ) : (
          <>
            {/* KPI Summary Row */}
            <section className="kpi-grid" aria-label="Mandi summary">
              <div className="kpi-card">
                <div className="kpi-head">
                  <div className="kpi-label">Total Lots</div>
                  <svg className="kpi-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="16" rx="2" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </div>
                <div className="kpi-value">{lots.length}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-head">
                  <div className="kpi-label">Weighment Pending</div>
                  <svg className="kpi-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <polyline points="12 7 12 12 15 14" />
                  </svg>
                </div>
                <div className="kpi-value kpi-amber">
                  {lots.filter((l) => l.weighmentStatus !== "Done").length}
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-head">
                  <div className="kpi-label">Payment Pending</div>
                  <svg className="kpi-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="2" y="6" width="20" height="12" rx="2" />
                    <circle cx="12" cy="12" r="2.5" />
                  </svg>
                </div>
                <div className="kpi-value kpi-amber">
                  {lots.filter((l) => l.paymentStatus !== "Paid").length}
                </div>
              </div>
              <button
                type="button"
                className={`kpi-card kpi-card-btn ${activeTab === "tickets" && ticketFilter === "Open" ? "kpi-card-active" : ""}`}
                onClick={() => {
                  setActiveTab("tickets");
                  setTicketFilter("Open");
                }}
              >
                <div className="kpi-head">
                  <div className="kpi-label">Open Tickets</div>
                  <svg className="kpi-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                </div>
                <div className="kpi-value kpi-red">
                  {tickets.filter((t) => t.status === "Open").length}
                </div>
              </button>
            </section>

            <div className="tab-bar">
              <div className="tab-group" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "lots"}
                  className={`btn btn-tall ${activeTab === "lots" ? "btn-primary" : ""}`}
                  onClick={() => setActiveTab("lots")}
                >
                  Lots ({lots.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "tickets"}
                  className={`btn btn-tall ${activeTab === "tickets" ? "btn-primary" : ""}`}
                  onClick={() => setActiveTab("tickets")}
                >
                  Tickets ({tickets.filter((t) => t.status === "Open").length} open /{" "}
                  {tickets.length})
                </button>
                {isDebugUiEnabled() && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "queries"}
                    className={`btn btn-tall ${activeTab === "queries" ? "btn-primary" : ""}`}
                    onClick={() => setActiveTab("queries")}
                  >
                    Queries ({queryLogs.filter((q) => !q.attachedIntent).length})
                  </button>
                )}
              </div>
              {statusMessage && <span className="clerk-flash">{statusMessage}</span>}
            </div>

            {activeTab === "lots" && (
              <>
                <section className="card" ref={formSectionRef}>
                  <div className="lots-header">
                    <div className="mode-heading-wrap">
                      <div className="card-label" style={{ marginBottom: 0 }}>
                        {editingLot ? `EDITING LOT ${editingLot.lotNumber}` : "ADD LOT"}
                      </div>
                      <span className={`mode-badge ${editingLot ? "mode-badge-edit" : "mode-badge-add"}`}>
                        {editingLot ? "Existing lot" : "New lot"}
                      </span>
                    </div>
                    <div className="clerk-voice-bar">
                      {speech.recognitionSupported && (
                        <button
                          type="button"
                          disabled={voiceUi.processing}
                          className={`btn clerk-mic-btn ${speech.isListening ? "clerk-mic-listening btn-danger" : "btn-secondary"}`}
                          onClick={handleSpeakLotDetails}
                        >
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
                            <rect x="9" y="2" width="6" height="12" rx="3" />
                            <path d="M5 10a7 7 0 0 0 14 0" />
                            <line x1="12" y1="17" x2="12" y2="22" />
                            <line x1="8" y1="22" x2="16" y2="22" />
                          </svg>
                          <span>
                            {voiceUi.processing
                              ? "Processing..."
                              : speech.isListening
                                ? "Listening..."
                                : "Speak lot details"}
                          </span>
                        </button>
                      )}
                      {canUndo && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={handleUndoLastChange}
                        >
                          Undo last change
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="voice-feedback" aria-live="polite">
                    {voiceUi.feedbackText && (
                      <p className={voiceUi.feedbackType === "error" ? "voice-feedback-error" : "voice-feedback-info"}>
                        {voiceUi.feedbackText}
                      </p>
                    )}
                    {!hasActiveVoiceMessage(voiceUi) && (
                      <p className="voice-example-line">
                        Say: Lot 42, turmeric, 18 bags, weighed, payment pending
                      </p>
                    )}
                  </div>

                  {voiceUi.confirmDiscardOpen && (
                    <div className="voice-draft-banner" role="status">
                      <p className="voice-draft-readback">Discard the current draft?</p>
                      <div className="action-row">
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => {
                            resetVoiceUi();
                            startClerkListening();
                          }}
                        >
                          Discard &amp; Speak
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() =>
                            setVoiceUi((prev) => ({ ...prev, confirmDiscardOpen: false }))
                          }
                        >
                          Keep Draft
                        </button>
                      </div>
                    </div>
                  )}

                  {voiceUi.pendingPrompt && (
                    <div className="voice-draft-banner" role="status">
                      <div className="voice-draft-title">
                        {voiceUi.pendingPrompt.status === "CONFIRM_UPDATE_EXISTING"
                          ? "Lot already exists"
                          : "Confirm lot"}
                      </div>
                      <p className="voice-draft-readback">{voiceUi.pendingPrompt.message}</p>
                      <div className="action-row">
                        {voiceUi.pendingPrompt.status === "CONFIRM_UPDATE_EXISTING" ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary"
                              onClick={() =>
                                applyVoiceDraftToTarget(
                                  voiceUi.pendingPrompt.parsed,
                                  voiceUi.pendingPrompt.existingLot,
                                  voiceUi.pendingPrompt.spokenText
                                )
                              }
                            >
                              Update Lot {voiceUi.pendingPrompt.existingLot.lotNumber}
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={() => {
                                const cleared = buildClerkDraft(
                                  { ...voiceUi.pendingPrompt.parsed, lotNumber: "" },
                                  null
                                );
                                setEditingLot(null);
                                setVoiceUi({
                                  ...createClearedVoiceUi(),
                                  heardText: voiceUi.pendingPrompt.spokenText,
                                  feedbackType: "info",
                                  feedbackText: "Lot number cleared. Please speak or type another lot number.",
                                  draft: {
                                    ...cleared,
                                    spokenText: voiceUi.pendingPrompt.spokenText
                                  }
                                });
                              }}
                            >
                              I meant a different number
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => {
                              if (voiceUi.pendingPrompt.status === "CONFIRM_APPLY_TO_OPEN") {
                                applyVoiceDraftToTarget(
                                  voiceUi.pendingPrompt.parsed,
                                  voiceUi.pendingPrompt.openLot,
                                  voiceUi.pendingPrompt.spokenText
                                );
                              } else {
                                const nextTarget = getLot(voiceUi.pendingPrompt.targetLotNumber);
                                applyVoiceDraftToTarget(
                                  voiceUi.pendingPrompt.parsed,
                                  nextTarget,
                                  voiceUi.pendingPrompt.spokenText
                                );
                              }
                            }}
                          >
                            {voiceUi.pendingPrompt.status === "CONFIRM_APPLY_TO_OPEN"
                              ? "Apply"
                              : "Open"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => {
                            resetVoiceUi();
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {voiceUi.draft && !editingLot && voiceUi.draft.draft.lotNumber && (
                    <div className="voice-new-lot-banner" role="status">
                      Adding new Lot {voiceUi.draft.draft.lotNumber}.
                    </div>
                  )}

                  {voiceUi.draft && (
                    <div className="voice-draft-banner" role="status">
                      <div className="voice-draft-title">Draft from voice - please review</div>
                      {voiceUi.draft.spokenSummary && (
                        <p className="voice-draft-readback">{voiceUi.draft.spokenSummary}</p>
                      )}
                      {voiceUi.draft.unchangedSummary && (
                        <p className="voice-example-line">{voiceUi.draft.unchangedSummary}</p>
                      )}
                      {voiceUi.draft.warnings && voiceUi.draft.warnings.length > 0 && (
                        <div className="voice-warning-list">
                          {voiceUi.draft.warnings.map((w) => (
                            <p key={w} className="voice-feedback-error">
                              {w}
                            </p>
                          ))}
                        </div>
                      )}
                      {voiceUi.draft.existingLot && voiceUi.draft.updatedFields.length > 0 && (
                        <div className="draft-diff-grid">
                          {voiceUi.draft.updatedFields.map((field) => (
                            <span key={field} className="draft-diff-item">
                              <strong>{field}:</strong>{" "}
                              {String(voiceUi.draft.existingLot[field] || "-")} &rarr;{" "}
                              <strong>{String(voiceUi.draft.draft[field] || "-")}</strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <LotForm
                    editingLot={editingLot}
                    draftValues={voiceUi.draft ? voiceUi.draft.draft : null}
                    highlightedFields={voiceUi.draft ? voiceUi.draft.updatedFields : []}
                    formError={lotFormError}
                    onSave={handleSaveLot}
                    onClear={() => {
                      const hadVoiceDraft = Boolean(voiceUi.draft);
                      setLotFormError("");
                      setStatusMessage("");
                      resetVoiceUi();
                      setEditingLot(
                        hadVoiceDraft && editingLot && editingLot.lotNumber
                          ? getLot(editingLot.lotNumber)
                          : null
                      );
                    }}
                  />
                </section>

                <section className="card">
                  <div className="lots-header">
                    <div className="card-label" style={{ marginBottom: 0 }}>
                      Current Lots ({lots.length})
                    </div>
                    <input
                      type="search"
                      className="search-input"
                      value={lotSearch}
                      onChange={(e) => setLotSearch(e.target.value)}
                      placeholder="Filter by lot or commodity..."
                      aria-label="Filter lots"
                    />
                  </div>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Lot</th>
                          <th>Commodity</th>
                          <th>Bags</th>
                          <th>Weighment</th>
                          <th>Payment</th>
                          <th>Expected Date</th>
                          <th>Note</th>
                          <th>Updated</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lots
                          .filter((lot) => {
                            const q = lotSearch.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              String(lot.lotNumber).toLowerCase().includes(q) ||
                              String(lot.commodity).toLowerCase().includes(q)
                            );
                          })
                          .map((lot) => {
                            const isEditing = Boolean(
                              editingLot && String(editingLot.lotNumber) === String(lot.lotNumber)
                            );
                            return (
                              <tr
                                key={String(lot.lotNumber)}
                                className={isEditing ? "row-editing" : ""}
                              >
                                <td>
                                  <strong>{lot.lotNumber}</strong>
                                </td>
                                <td>{lot.commodity}</td>
                                <td>{lot.bags}</td>
                                <td>
                                  <span
                                    className={`badge ${
                                      lot.weighmentStatus === "Done"
                                        ? "badge-resolved"
                                        : lot.weighmentStatus === "Pending"
                                          ? "badge-amber"
                                          : "badge-open"
                                    }`}
                                  >
                                    {lot.weighmentStatus || "Empty"}
                                  </span>
                                </td>
                                <td>
                                  <span
                                    className={`badge ${
                                      lot.paymentStatus === "Paid"
                                        ? "badge-resolved"
                                        : lot.paymentStatus === "Pending"
                                          ? "badge-amber"
                                          : "badge-open"
                                    }`}
                                  >
                                    {lot.paymentStatus || "Empty"}
                                  </span>
                                </td>
                                <td>{lot.expectedPaymentDate || "-"}</td>
                                <td>{lot.clerkNote || "-"}</td>
                                <td>{lot.lastUpdated || "-"}</td>
                                <td>
                                  <button
                                    type="button"
                                    className="btn"
                                    onClick={() => handleEditLot(lot)}
                                  >
                                    Edit
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}

            {activeTab === "tickets" && (
              <section className="card">
                <div className="lots-header">
                  <div className="card-label" style={{ marginBottom: 0 }}>
                    Farmer Tickets — Showing: {ticketFilter}
                  </div>
                  <div className="filter-pills" role="group" aria-label="Filter tickets by status">
                    {[
                      { key: "All", label: `All (${tickets.length})` },
                      {
                        key: "Open",
                        label: `Open (${tickets.filter((t) => t.status === "Open").length})`
                      },
                      {
                        key: "Resolved",
                        label: `Resolved (${tickets.filter((t) => t.status === "Resolved").length})`
                      }
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={ticketFilter === opt.key}
                        className={`btn ${ticketFilter === opt.key ? "btn-primary" : ""}`}
                        onClick={() => setTicketFilter(opt.key)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <TicketTable
                  tickets={tickets}
                  lots={lots}
                  statusFilter={ticketFilter}
                  onFilterStatus={(status) => setTicketFilter(status)}
                  onResolve={handleResolveTicket}
                  onReopen={handleReopenTicket}
                />
              </section>
            )}

            {isDebugUiEnabled() && activeTab === "queries" && (
              <section className="card">
                <div className="card-label">Low-Confidence &amp; Failed Queries (Learning Loop)</div>
                {queryLogs.length === 0 ? (
                  <p className="empty-state">No low-confidence queries logged yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Time</th>
                          <th>Query</th>
                          <th>Predicted</th>
                          <th>Confidence</th>
                          <th>Attach to Intent</th>
                        </tr>
                      </thead>
                      <tbody>
                        {queryLogs.map((q) => {
                          const selected = logIntents[q.id] || q.attachedIntent || q.predictedIntent || "status";
                          return (
                            <tr key={q.id}>
                              <td>{q.createdAt}</td>
                              <td>{q.text}</td>
                              <td>{q.predictedIntent}</td>
                              <td>{q.confidence.toFixed(2)}</td>
                              <td>
                                {q.attachedIntent ? (
                                  <span className="badge badge-resolved">
                                    Attached: {q.attachedIntent}
                                  </span>
                                ) : (
                                  <div className="reply-inline">
                                    <select
                                      value={selected}
                                      onChange={(e) =>
                                        setLogIntents((prev) => ({
                                          ...prev,
                                          [q.id]: e.target.value
                                        }))
                                      }
                                      aria-label={`Intent for ${q.text}`}
                                    >
                                      {INTENTS.map((intentName) => (
                                        <option key={intentName} value={intentName}>
                                          {intentName}
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      className="btn btn-primary"
                                      onClick={() => {
                                        attachQueryToIntent(q.id, selected);
                                        setStatusMessage(
                                          `Attached query to "${selected}" for offline matcher.`
                                        );
                                        refreshData();
                                      }}
                                    >
                                      Attach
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
                )}
              </section>
            )}

            <section className="card danger-zone" aria-label="Danger zone">
              <div className="danger-zone-inner">
                <div>
                  <div className="card-label danger-label">Danger zone</div>
                  <p className="danger-note">
                    Restore the 10 original sample lots and clear all tickets.
                  </p>
                </div>
                <button type="button" className="btn btn-danger" onClick={handleResetSample}>
                  Reset sample data
                </button>
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}
