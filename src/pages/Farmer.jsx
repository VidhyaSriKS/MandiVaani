import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../i18n/useI18n.js";
import LanguagePill from "../components/LanguagePill.jsx";
import MicButton from "../components/MicButton.jsx";
import ConfirmCard from "../components/ConfirmCard.jsx";
import StatusCard from "../components/StatusCard.jsx";
import Keypad from "../components/Keypad.jsx";
import { useSpeech } from "../hooks/useSpeech.js";
import { isDebugUiEnabled, isEmbeddingIntentEnabled } from "../config/featureFlags.js";
import {
  confirmAndCreateDisputeTicket,
  isCancelPhrase,
  isNoLotPhrase,
  parseDisputeCategory,
  resolveDisputeLotStep
} from "../lib/disputeFlow.js";
import { classifyWithFallback, initEmbeddingClassifier } from "../lib/embeddingIntent.js";
import { evaluateFarmerQuery, searchLotsByFilters } from "../lib/farmerLookup.js";
import { extractSlots, parseUtterance } from "../lib/parseUtterance.js";
import { isCountableSpeechFailure } from "../lib/speechFailure.js";
import { buildStatusSentence, buildTicketUpdateText } from "../lib/statusText.js";
import {
  STORE_EVENT,
  createTicket,
  getLot,
  getTicketsForLot,
  listLots,
  logLowConfidenceQuery
} from "../lib/store.js";

/* ============================================================================
 * Yes / No intent detection (multilingual)
 * ============================================================================ */

function isYes(text) {
  return /\b(yes|yeah|yep|correct|right|ok|okay|sure)\b|ஆம்|ஆமா|ஆமாம்|சரி|हाँ|हां|सही|जी/i.test(
    text
  );
}

function isNo(text) {
  return /\b(no|nope|wrong|incorrect|not)\b|இல்லை|இல்ல|தவறு|नहीं|ना|गलत/i.test(text);
}

/* ============================================================================
 * Farmer Page Component (Read-Only on Lots)
 * ---------------------------------------------------------------------------
 * Looks up by lot number only. Never creates or modifies lot records.
 * Any commodity or bag count spoken by the farmer is treated as an optional
 * cross-check against the stored record; mismatches offer a "details
 * mismatch" ticket after explicit confirmation.
 * ============================================================================ */

export default function Farmer() {
  const { t, lang, setLang } = useI18n();
  const [hasGreeted, setHasGreeted] = useState(false);
  const [step, setStep] = useState("IDLE");
  const [parsed, setParsed] = useState({
    lotNumber: null,
    commodity: null,
    bags: null,
    issueType: null
  });
  const [mismatchContext, setMismatchContext] = useState(null);
  const [matchedLot, setMatchedLot] = useState(null);
  const [disputeDraft, setDisputeDraft] = useState(null);
  const [convGoal, setConvGoal] = useState(null);
  const [findTries, setFindTries] = useState(0);
  const [understoodInfo, setUnderstoodInfo] = useState(null);
  const [pendingIntent, setPendingIntent] = useState(null);
  const [intentSource, setIntentSource] = useState("rules");
  const [modelProgress, setModelProgress] = useState(null);
  const [transcript, setTranscript] = useState("");
  const [replyText, setReplyText] = useState("");
  const [statusInfo, setStatusInfo] = useState(null);
  const [isThinking, setIsThinking] = useState(false);
  const [failureCount, setFailureCount] = useState(0);
  const [showKeypad, setShowKeypad] = useState(false);
  const [showCallClerk, setShowCallClerk] = useState(false);
  const [showManualFallback, setShowManualFallback] = useState(false);
  const [manualText, setManualText] = useState("");
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const speech = useSpeech(lang);

  // Listen for cross-tab updates (seeding runs once at app start in App.jsx)
  useEffect(() => {
    const handleSync = () => {
      // Nothing cached outside localStorage; lookups always read fresh from store
    };
    window.addEventListener("storage", handleSync);
    window.addEventListener(STORE_EVENT, handleSync);
    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener(STORE_EVENT, handleSync);
    };
  }, []);

  // Lazily load optional on-device embedding model AFTER main screen mounts
  useEffect(() => {
    if (!isEmbeddingIntentEnabled()) return undefined;
    setModelProgress(0);
    return initEmbeddingClassifier({
      onProgress: (pct) => setModelProgress(pct),
      onReady: () => setModelProgress(null),
      onFallback: () => {
        setModelProgress(null);
        setIntentSource("rules");
      }
    });
  }, []);

  /* ---------- Speech helper: show + speak ---------- */
  const say = (localText, enText, onDone) => {
    setReplyText(localText);
    speech.speak(localText, enText || localText, onDone);
  };

  const getTranslatedCommodity = (comm) => {
    if (!comm) return "";
    const key = `commodity${comm.charAt(0).toUpperCase()}${comm.slice(1)}`;
    return t(key);
  };

  /* ---------- Display & speak stored lot status (read-only) ---------- */
  const showLotStatus = (lot) => {
    const tickets = getTicketsForLot(lot.lotNumber);
    const ticketNote = buildTicketUpdateText(tickets, lang);
    const ticketNoteEn = buildTicketUpdateText(tickets, "en-IN");

    if (!lot.weighmentStatus || !lot.paymentStatus) {
      setStep("MISSING_DATA_OFFER");
      setShowCallClerk(false);
      const localSentence = buildStatusSentence(lot, lang);
      const enSentence = buildStatusSentence(lot, "en-IN");

      setStatusInfo({
        color: "red",
        badge: t("badgeNotUpdated"),
        summary: localSentence,
        lot: lot.lotNumber,
        commodity: getTranslatedCommodity(lot.commodity),
        bags: lot.bags,
        statusText: t("statusNotUpdated"),
        ticketNote
      });

      const queryPrompt = t("wouldYouRaiseQuery");
      const localFull = ticketNote
        ? `${localSentence} ${ticketNote}`
        : `${localSentence} ${queryPrompt}`;
      const enFull = ticketNoteEn
        ? `${enSentence} ${ticketNoteEn}`
        : `${enSentence} Would you like to raise a query?`;

      say(localFull, enFull);
      return;
    }

    const localSentence = buildStatusSentence(lot, lang);
    const enSentence = buildStatusSentence(lot, "en-IN");
    const fullLocal = ticketNote ? `${localSentence} ${ticketNote}` : localSentence;
    const fullEn = ticketNoteEn ? `${enSentence} ${ticketNoteEn}` : enSentence;

    let color = "amber";
    let badge = t("badgeWeighmentPending");
    let statusText = t("statusValueWeighmentPending");

    if (lot.weighmentStatus === "Done" && lot.paymentStatus === "Paid") {
      color = "green";
      badge = t("badgeComplete");
      statusText = t("statusValueDonePaid");
    } else if (lot.weighmentStatus === "Done" && lot.paymentStatus === "Pending") {
      color = "amber";
      badge = t("badgePaymentPending");
      statusText = t("statusValueWeighedPayPending");
    }

    setStatusInfo({
      color,
      badge,
      summary: localSentence,
      lot: lot.lotNumber,
      commodity: getTranslatedCommodity(lot.commodity),
      bags: lot.bags,
      statusText,
      ticketNote,
      clerkNote: (lot.clerkNote || "").trim(),
      weighmentDone: lot.weighmentStatus === "Done",
      paymentPaid: lot.paymentStatus === "Paid"
    });

    setStep("IDLE");
    setShowCallClerk(false);
    say(fullLocal, fullEn);
  };

  /* ---------- Lookup by lot number only + optional cross-check ---------- */
  const handleLookupByLot = (extracted) => {
    const lot = getLot(extracted.lotNumber);
    const evaluation = evaluateFarmerQuery(extracted, lot);

    if (evaluation.status === "NOT_FOUND") {
      setStep("IDLE");
      setMismatchContext(null);
      setShowKeypad(true);
      setShowCallClerk(true);
      setStatusInfo({
        color: "red",
        badge: t("badgeNotFound"),
        summary: t("lotNotFound", { lot: extracted.lotNumber }),
        lot: extracted.lotNumber,
        commodity: "-",
        bags: "-",
        statusText: t("statusValueNotFound"),
        ticketNote: ""
      });
      const localMsg = t("lotNotFound", { lot: extracted.lotNumber });
      const enMsg = `I can't find Lot ${extracted.lotNumber}. Please call the clerk.`;
      say(localMsg, enMsg);
      return;
    }

    if (evaluation.status === "MISMATCH") {
      // Never modify the stored lot; show recorded values and ask "Is that correct?"
      setStep("CONFIRM_MISMATCH");
      setShowCallClerk(false);
      setMismatchContext({
        lot,
        issueType: extracted.issueType,
        farmerSaid: evaluation.farmerSaid,
        recorded: evaluation.recorded
      });
      setParsed({
        lotNumber: lot.lotNumber,
        commodity: lot.commodity,
        bags: lot.bags,
        issueType: extracted.issueType
      });

      const localPrompt = t("mismatchPrompt", {
        lot: lot.lotNumber,
        bags: lot.bags,
        commodity: getTranslatedCommodity(lot.commodity)
      });
      const enPrompt = `Record shows Lot ${lot.lotNumber}: ${lot.bags} bags ${lot.commodity}. Is that correct?`;
      say(localPrompt, enPrompt);
      return;
    }

    setMismatchContext(null);
    setParsed({
      lotNumber: lot.lotNumber,
      commodity: lot.commodity,
      bags: lot.bags,
      issueType: extracted.issueType
    });

    if (evaluation.status === "DISPUTE") {
      setStep("DISPUTE_SUBTYPE");
      setShowCallClerk(false);
      say(t("disputeQuestion"), "Is it about weight, rate or payment?");
      return;
    }

    showLotStatus(lot);
  };

  /* ---------- Mismatch confirmation handlers ---------- */
  const handleMismatchYes = () => {
    if (!mismatchContext) return;
    const { lot, issueType } = mismatchContext;
    setMismatchContext(null);
    if (issueType === "dispute") {
      setStep("DISPUTE_SUBTYPE");
      say(t("disputeQuestion"), "Is it about weight, rate or payment?");
      return;
    }
    showLotStatus(lot);
  };

  const handleMismatchNo = () => {
    setMismatchContext(null);
    setStep("IDLE");
    say(
      t("noLotHeard"),
      "I could not hear a lot number. Please say your lot number, for example Lot 42."
    );
  };

  const handleRaiseMismatchTicket = () => {
    if (!mismatchContext) return;
    const { lot, farmerSaid, recorded } = mismatchContext;
    const farmerParts = [];
    if (farmerSaid.commodity) farmerParts.push(farmerSaid.commodity);
    if (farmerSaid.bags !== null) farmerParts.push(`${farmerSaid.bags} bags`);
    const farmerText = farmerParts.join(", ") || "different details";
    const recordedText = `${recorded.bags} bags ${recorded.commodity}`;

    const ticket = createTicket({
      lotNumber: lot.lotNumber,
      commodity: lot.commodity,
      issueType: "Details Mismatch",
      isDispute: true,
      farmerSaid: farmerText,
      recordedDetails: recordedText
    });

    setStatusInfo({
      color: "red",
      badge: t("badgeMismatch"),
      summary: t("mismatchTicketCreated", { id: ticket.id }),
      lot: lot.lotNumber,
      commodity: getTranslatedCommodity(lot.commodity),
      bags: lot.bags,
      statusText: t("statusValueOpenTicket", { id: ticket.id }),
      ticketNote: ""
    });

    setMismatchContext(null);
    setStep("IDLE");
    say(
      t("mismatchTicketCreated", { id: ticket.id }),
      `Details mismatch ticket ${ticket.id} created. The clerk has been informed.`
    );
  };

  /* ---------- Dispute guided steps: lot -> type -> read-back -> Yes -> create ---------- */
  const translateDisputeCategory = (category) =>
    category === "Weight"
      ? t("disputeWeight")
      : category === "Rate"
        ? t("disputeRate")
        : t("disputePayment");

  const handleSelectDisputeType = (category) => {
    const lotNum = disputeDraft ? disputeDraft.lotNumber : parsed.lotNumber;
    if (!lotNum || !getLot(lotNum)) {
      setDisputeDraft(null);
      setStep("DISPUTE_ASK_LOT");
      setShowKeypad(true);
      say(t("disputeAskLot"), "Sure. Which lot number is it about?");
      return;
    }
    setDisputeDraft({ lotNumber: lotNum, category });
    setParsed((prev) => ({ ...prev, lotNumber: lotNum }));
    setStep("DISPUTE_CONFIRM");
    const catLabel = translateDisputeCategory(category);
    say(
      t("disputeReadback", { lot: lotNum, category: catLabel }),
      `Complaint about ${category} for Lot ${lotNum}. Correct?`
    );
  };

  const handleCreateDispute = (category) => {
    const lotNum = disputeDraft ? disputeDraft.lotNumber : parsed.lotNumber;
    const ticket = confirmAndCreateDisputeTicket({ lotNumber: lotNum, category });
    if (!ticket) return;

    const lotRecord = getLot(ticket.lotNumber);
    const commodity = lotRecord ? lotRecord.commodity : "unknown";
    const bags = lotRecord ? lotRecord.bags : "-";
    const translatedCategory = translateDisputeCategory(category);

    setStatusInfo({
      color: "red",
      badge: t("badgeDisputeTicket"),
      summary: t("disputeSummary", {
        id: ticket.id,
        category: translatedCategory,
        lot: ticket.lotNumber
      }),
      lot: ticket.lotNumber,
      commodity: getTranslatedCommodity(commodity),
      bags,
      statusText: t("statusValueOpenTicket", { id: ticket.id }),
      ticketNote: ""
    });

    setDisputeDraft(null);
    setStep("IDLE");
    say(
      t("ticketCreated", { id: ticket.id }),
      `Your complaint number is ${ticket.id}. The clerk has been informed.`
    );
  };

  /* ---------- Missing-data query (only after user confirms) ---------- */
  const handleRaiseMissingQuery = () => {
    const lot = getLot(parsed.lotNumber);
    const ticket = createTicket({
      lotNumber: parsed.lotNumber,
      commodity: lot ? lot.commodity : "unknown",
      issueType: "Missing Status Query",
      isDispute: false
    });
    setStep("IDLE");
    say(
      t("querySent", { id: ticket.id }),
      `Query ${ticket.id} has been sent to the clerk.`
    );
  };

  /* ---------- Intent label lookup ---------- */
  const getIntentLabel = (intent) => {
    const map = {
      status: t("intentStatus"),
      find: t("intentFind"),
      count: t("intentCount"),
      list: t("intentList"),
      dispute: t("intentDispute"),
      repeat: t("intentRepeat"),
      slower: t("intentSlower"),
      switch_language: t("intentSwitchLanguage"),
      no_lot_number: t("intentNoLotNumber")
    };
    return map[intent] || t("intentStatus");
  };

  /* ---------- Execute a confirmed/high-confidence intent ---------- */
  const executeIntent = (intent, extracted, rawText) => {
    if (intent === "no_lot_number") {
      setConvGoal((prev) => prev || "status");
      setFindTries(0);
      setStep("FIND_LOT_BY_ATTRS");
      setShowKeypad(true);
      setShowCallClerk(true);
      say(
        t("noLotFindPrompt"),
        "No problem. Tell me your crop and how many bags, for example '20 bags of maize'."
      );
      return;
    }

    if (intent === "repeat") {
      setStep("IDLE");
      speech.replay();
      return;
    }

    if (intent === "slower") {
      setStep("IDLE");
      speech.setSlowSpeech(true);
      say(t("slowSpeechEnabled"), "Slow speech is now on.");
      return;
    }

    if (intent === "switch_language") {
      setStep("IDLE");
      const lower = String(rawText || "").toLowerCase();
      let next = lang === "ta-IN" ? "hi-IN" : lang === "hi-IN" ? "en-IN" : "ta-IN";
      if (/tamil|தமிழ்|तमिल/i.test(lower)) next = "ta-IN";
      else if (/hindi|हिंदी|இந்தி/i.test(lower)) next = "hi-IN";
      else if (/english|ஆங்கிலம்|अंग्रेज़ी/i.test(lower)) next = "en-IN";
      setLang(next);
      setBannerDismissed(false);
      return;
    }

    if (intent === "count" && !extracted.lotNumber) {
      const lots = listLots();
      const slots = extractSlots(rawText);
      const search = searchLotsByFilters(slots, lots);
      if (search.mode === "search") {
        setStep("IDLE");
        say(
          t("countFilteredSummary", { count: search.matches.length }),
          `${search.matches.length} matching lots found.`
        );
        return;
      }
      const pending = lots.filter(
        (l) => l.weighmentStatus !== "Done" || l.paymentStatus !== "Paid"
      ).length;
      setStep("IDLE");
      say(
        t("countSummary", { total: lots.length, pending }),
        `There are ${lots.length} lots in total, with ${pending} pending.`
      );
      return;
    }

    if (intent === "list" && !extracted.lotNumber) {
      const lots = listLots();
      const preview = lots
        .slice(0, 6)
        .map((l) => l.lotNumber)
        .join(", ");
      setStep("IDLE");
      say(
        t("listSummary", { total: lots.length, lots: preview || "-" }),
        `Current ${lots.length} lots: ${preview || "-"}.`
      );
      return;
    }

    if (!extracted.lotNumber) {
      if (intent === "dispute") {
        setConvGoal("complaint");
        setDisputeDraft({ lotNumber: null, category: null });
        setStep("DISPUTE_ASK_LOT");
        setShowKeypad(true);
        say(t("disputeAskLot"), "Sure. Which lot number is it about?");
        return;
      }

      const slots = extractSlots(rawText);
      const search = searchLotsByFilters(slots, listLots());
      if (search.mode === "search") {
        const count = search.matches.length;
        if (count === 0) {
          setStep("IDLE");
          setShowKeypad(true);
          setShowCallClerk(true);
          say(
            t("searchNoMatch"),
            "No matching lot was found. Please enter your lot number on the keypad or call the clerk."
          );
          return;
        }
        if (count === 1) {
          const onlyLot = search.matches[0];
          const localComm = getTranslatedCommodity(onlyLot.commodity);
          setMatchedLot(onlyLot);
          setParsed({
            lotNumber: onlyLot.lotNumber,
            commodity: onlyLot.commodity,
            bags: onlyLot.bags,
            issueType: extracted.issueType
          });
          setStep("CONFIRM_FOUND_LOT");
          say(
            t("searchSingleMatch", {
              lot: onlyLot.lotNumber,
              commodity: localComm,
              bags: onlyLot.bags
            }),
            `I found Lot ${onlyLot.lotNumber}, ${onlyLot.commodity}, ${onlyLot.bags} bags. Is this your lot?`
          );
          return;
        }
        if (count <= 3) {
          const localSummaries = search.matches
            .map((m) =>
              t("searchMatchItem", {
                lot: m.lotNumber,
                commodity: getTranslatedCommodity(m.commodity),
                bags: m.bags
              })
            )
            .join("; ");
          const enSummaries = search.matches
            .map((m) => `Lot ${m.lotNumber} (${m.commodity}, ${m.bags} bags)`)
            .join("; ");
          setStep("IDLE");
          say(
            t("searchMultiMatch", { count, summaries: localSummaries }),
            `${count} lots match: ${enSummaries}. Which one is yours?`
          );
          return;
        }
        setStep("IDLE");
        setShowKeypad(true);
        say(
          t("searchManyMatch", { count }),
          `${count} lots match. How many bags, or what is your lot number?`
        );
        return;
      }

      setStep("IDLE");
      say(
        t("slotFillPrompt"),
        "Please tell me your lot number, or your crop and bags."
      );
      return;
    }

    const withIssue =
      intent === "dispute" && extracted.issueType !== "dispute"
        ? { ...extracted, issueType: "dispute" }
        : extracted;

    handleLookupByLot(withIssue);
  };

  /* ---------- Process transcript from speech or text ---------- */
  const processTranscript = async (text) => {
    setTranscript(text);

    if (isCancelPhrase(text)) {
      setConvGoal(null);
      setDisputeDraft(null);
      setMatchedLot(null);
      setPendingIntent(null);
      setMismatchContext(null);
      setFindTries(0);
      setFailureCount(0);
      setStatusInfo(null);
      setUnderstoodInfo(null);
      setShowCallClerk(false);
      setStep("IDLE");
      say(t("cancelledFlow"), "Okay, cancelled. How can I help you?");
      return;
    }

    if (step === "DISPUTE_ASK_LOT") {
      if (isNoLotPhrase(text)) {
        setFailureCount(0);
        setFindTries(0);
        setConvGoal("complaint");
        setStep("FIND_LOT_BY_ATTRS");
        setShowKeypad(true);
        setShowCallClerk(true);
        say(
          t("noLotFindPrompt"),
          "No problem. Tell me your crop and how many bags, for example '20 bags of maize'."
        );
        return;
      }
      const res = resolveDisputeLotStep(text);
      if (res.action === "ASK_LOT") {
        say(t("disputeAskLot"), "Sure. Which lot number is it about?");
        return;
      }
      if (res.action === "NOT_FOUND") {
        setDisputeDraft(null);
        setConvGoal(null);
        setStep("IDLE");
        setShowKeypad(true);
        setShowCallClerk(true);
        setStatusInfo({
          color: "red",
          badge: t("badgeNotFound"),
          summary: t("lotNotFound", { lot: res.lotNumber }),
          lot: res.lotNumber,
          commodity: "-",
          bags: "-",
          statusText: t("statusValueNotFound"),
          ticketNote: ""
        });
        say(
          t("lotNotFound", { lot: res.lotNumber }),
          `I can't find Lot ${res.lotNumber}. Please call the clerk.`
        );
        return;
      }
      setFailureCount(0);
      setDisputeDraft({ lotNumber: res.lot.lotNumber, category: null });
      setParsed({
        lotNumber: res.lot.lotNumber,
        commodity: res.lot.commodity,
        bags: res.lot.bags,
        issueType: "dispute"
      });
      setStep("DISPUTE_SUBTYPE");
      say(t("disputeQuestion"), "Is it about weight, rate or payment?");
      return;
    }

    if (step === "FIND_LOT_BY_ATTRS") {
      const directLot = parseUtterance(text).lotNumber;
      if (directLot) {
        const found = getLot(directLot);
        if (!found) {
          setConvGoal(null);
          setStep("IDLE");
          setShowKeypad(true);
          setShowCallClerk(true);
          say(t("cantFindCallClerk"), "I can't find it. Please call the clerk.");
          return;
        }
        setFailureCount(0);
        if (convGoal === "complaint") {
          setDisputeDraft({ lotNumber: found.lotNumber, category: null });
          setParsed({
            lotNumber: found.lotNumber,
            commodity: found.commodity,
            bags: found.bags,
            issueType: "dispute"
          });
          setStep("DISPUTE_SUBTYPE");
          say(t("disputeQuestion"), "Is it about weight, rate or payment?");
        } else {
          setConvGoal(null);
          showLotStatus(found);
        }
        return;
      }

      const slots = extractSlots(text);
      const search = searchLotsByFilters(slots, listLots());
      if (search.mode === "none") {
        const nextTry = findTries + 1;
        setFindTries(nextTry);
        if (nextTry >= 2) {
          setConvGoal(null);
          setStep("IDLE");
          setShowKeypad(true);
          setShowCallClerk(true);
          say(t("cantFindCallClerk"), "I can't find it. Please call the clerk.");
        } else {
          say(
            t("noLotFindPrompt"),
            "No problem. Tell me your crop and how many bags, for example '20 bags of maize'."
          );
        }
        return;
      }

      setFailureCount(0);
      setFindTries(0);
      const count = search.matches.length;
      if (count === 0) {
        setConvGoal(null);
        setStep("IDLE");
        setShowKeypad(true);
        setShowCallClerk(true);
        say(t("cantFindCallClerk"), "I can't find it. Please call the clerk.");
        return;
      }
      if (count === 1) {
        const onlyLot = search.matches[0];
        setMatchedLot(onlyLot);
        setParsed({
          lotNumber: onlyLot.lotNumber,
          commodity: onlyLot.commodity,
          bags: onlyLot.bags,
          issueType: convGoal === "complaint" ? "dispute" : "status_check"
        });
        setStep("CONFIRM_FOUND_LOT");
        say(
          t("searchSingleMatch", {
            lot: onlyLot.lotNumber,
            commodity: getTranslatedCommodity(onlyLot.commodity),
            bags: onlyLot.bags
          }),
          `I found Lot ${onlyLot.lotNumber}, ${onlyLot.commodity}, ${onlyLot.bags} bags. Is this your lot?`
        );
        return;
      }
      if (count <= 3) {
        const localSummaries = search.matches
          .map((m) =>
            t("searchMatchItem", {
              lot: m.lotNumber,
              commodity: getTranslatedCommodity(m.commodity),
              bags: m.bags
            })
          )
          .join("; ");
        const enSummaries = search.matches
          .map((m) => `Lot ${m.lotNumber} (${m.commodity}, ${m.bags} bags)`)
          .join("; ");
        setStep("DISPUTE_ASK_LOT");
        say(
          t("searchMultiMatch", { count, summaries: localSummaries }),
          `${count} lots match: ${enSummaries}. Which one is yours?`
        );
        return;
      }
      setShowKeypad(true);
      say(
        t("searchManyMatch", { count }),
        `${count} lots match. How many bags, or what is your lot number?`
      );
      return;
    }

    if (step === "DISPUTE_CONFIRM" && disputeDraft) {
      if (isYes(text)) {
        setConvGoal(null);
        handleCreateDispute(disputeDraft.category);
      } else if (isNo(text)) {
        setDisputeDraft(null);
        setConvGoal(null);
        setStep("IDLE");
        say(t("noQueryRaised"), "Okay, no query was raised.");
      } else {
        say(t("sayYesOrNo"), "Please say yes or no, or tap Yes or No.");
      }
      return;
    }

    if (step === "CONFIRM_FOUND_LOT" && matchedLot) {
      if (isYes(text)) {
        const lot = matchedLot;
        setMatchedLot(null);
        if (convGoal === "complaint") {
          setDisputeDraft({ lotNumber: lot.lotNumber, category: null });
          setParsed({
            lotNumber: lot.lotNumber,
            commodity: lot.commodity,
            bags: lot.bags,
            issueType: "dispute"
          });
          setStep("DISPUTE_SUBTYPE");
          say(t("disputeQuestion"), "Is it about weight, rate or payment?");
        } else {
          setConvGoal(null);
          showLotStatus(lot);
        }
      } else if (isNo(text)) {
        setMatchedLot(null);
        setConvGoal(null);
        setStep("IDLE");
        say(
          t("noLotHeard"),
          "I could not hear a lot number. Please say your lot number, for example Lot 42."
        );
      } else {
        say(t("sayYesOrNo"), "Please say yes or no, or tap Yes or No.");
      }
      return;
    }

    if (step === "CONFIRM_INTENT" && pendingIntent) {
      if (isYes(text)) {
        const { intent, extracted, text: origText } = pendingIntent;
        setPendingIntent(null);
        setFailureCount(0);
        executeIntent(intent, extracted, origText);
      } else if (isNo(text)) {
        setPendingIntent(null);
        setStep("IDLE");
        const nextFail = failureCount + 1;
        setFailureCount(nextFail);
        if (nextFail >= 2) {
          setShowKeypad(true);
          setShowCallClerk(true);
          say(
            t("speechFailedKeypad"),
            "Sorry, I didn't catch that. Please enter your lot number on the keypad or call the clerk."
          );
        } else {
          say(
            t("slotFillPrompt"),
            "Please tell me your lot number, or your crop and bags."
          );
        }
      } else {
        say(t("sayYesOrNo"), "Please say yes or no, or tap Yes or No.");
      }
      return;
    }

    if (step === "CONFIRM_MISMATCH") {
      if (isYes(text)) {
        handleMismatchYes();
      } else if (isNo(text)) {
        handleMismatchNo();
      } else {
        say(t("sayYesOrNo"), "Please say yes or no, or tap Yes or No.");
      }
      return;
    }

    if (step === "MISMATCH_TICKET_OFFER") {
      if (isYes(text)) {
        handleRaiseMismatchTicket();
      } else if (isNo(text)) {
        setMismatchContext(null);
        setStep("IDLE");
        say(t("noQueryRaised"), "Okay, no query was raised.");
      } else {
        say(t("sayYesOrNo"), "Please say yes or no.");
      }
      return;
    }

    if (step === "DISPUTE_SUBTYPE") {
      const cat = parseDisputeCategory(text);
      if (cat) handleSelectDisputeType(cat);
      else say(t("sayWeightRatePayment"), "Please say weight, rate, or payment.");
      return;
    }

    if (step === "MISSING_DATA_OFFER") {
      if (isYes(text)) handleRaiseMissingQuery();
      else if (isNo(text)) {
        setStep("IDLE");
        say(t("noQueryRaised"), "Okay, no query was raised.");
      } else {
        say(t("sayYesOrNo"), "Please say yes or no.");
      }
      return;
    }

    // Clear previous result card at the start of every new question
    setStatusInfo(null);
    setShowCallClerk(false);
    setUnderstoodInfo(null);

    // Offline NLU: extract slots via rules/fuzzy; classify intent via optional model or rules fallback
    setIsThinking(true);
    let intentResult;
    try {
      intentResult = await classifyWithFallback(text);
    } finally {
      setIsThinking(false);
    }
    const slots = extractSlots(text);
    const extracted = parseUtterance(text);
    const { intent, confidence, source } = intentResult;
    setIntentSource(source);

    const searchCheck = searchLotsByFilters(slots, listLots());
    const hasUsableSlots = Boolean(extracted.lotNumber) || searchCheck.mode === "search";

    const filterEntries = [];
    if (extracted.lotNumber) filterEntries.push(`lot = ${extracted.lotNumber}`);
    for (const [k, v] of Object.entries(searchCheck.filters || {})) {
      filterEntries.push(`${k} = ${v}`);
    }
    setUnderstoodInfo({
      heard: text,
      intent,
      filters: filterEntries.join(", ") || "-"
    });

    if (hasUsableSlots || confidence >= 0.75) {
      setFailureCount(0);
      executeIntent(intent, extracted, text);
      return;
    }

    if (confidence >= 0.45) {
      setFailureCount(0);
      logLowConfidenceQuery({ text, predictedIntent: intent, confidence });
      setPendingIntent({ intent, extracted, text });
      setParsed(extracted);
      setStep("CONFIRM_INTENT");
      const intentLabel = getIntentLabel(intent);
      say(
        t("didYouMean", { intent: intentLabel }),
        `Did you mean: ${intentLabel}?`
      );
      return;
    }

    // Below 0.45: log failure, ask one short slot-filling question; after 2 failures show keypad + Call clerk
    logLowConfidenceQuery({ text, predictedIntent: intent, confidence });
    const nextFail = failureCount + 1;
    setFailureCount(nextFail);
    if (nextFail >= 2) {
      setShowKeypad(true);
      setShowCallClerk(true);
      say(
        t("speechFailedKeypad"),
        "Sorry, I didn't catch that. Please enter your lot number on the keypad or call the clerk."
      );
    } else {
      say(
        t("slotFillPrompt"),
        "Please tell me your lot number, or your crop and bags."
      );
    }
  };

  /* ---------- Begin a listen cycle ---------- */
  const beginListenCycle = () => {
    speech.startListening({
      onTranscript: (text) => {
        processTranscript(text);
      },
      onFailure: (code) => {
        if (code === "unsupported" || code === "not-allowed") {
          setShowKeypad(true);
          return;
        }
        if (!isCountableSpeechFailure(code)) {
          return;
        }
        setFailureCount((prev) => {
          const next = prev + 1;
          if (next >= 2) {
            setShowKeypad(true);
            setShowCallClerk(true);
            say(
              t("speechFailedKeypad"),
              "Sorry, I didn't catch that. Please enter your lot number on the keypad or call the clerk."
            );
          } else {
            say(
              t("speechFailed"),
              "Sorry, I didn't catch that. Please say it again."
            );
          }
          return next;
        });
      }
    });
  };

  /* ---------- Mic tap handler ---------- */
  const handleMicTap = () => {
    if (!speech.recognitionSupported) {
      setShowKeypad(true);
      return;
    }
    if (speech.isListening) {
      speech.stopListening();
      return;
    }
    if (failureCount >= 2) {
      setFailureCount(0);
    }
    if (!hasGreeted) {
      setHasGreeted(true);
      const greetingLocal = t("greeting");
      const greetingEn = "Vanakkam. Please tell me your lot number and your question.";
      say(greetingLocal, greetingEn, () => {
        beginListenCycle();
      });
      return;
    }
    beginListenCycle();
  };

  /* ---------- Keypad lot submission (direct lookup or dispute lot step) ---------- */
  const handleKeypadSubmit = (lotNum) => {
    if (step === "DISPUTE_ASK_LOT") {
      processTranscript(lotNum);
      return;
    }
    setStatusInfo(null);
    setShowCallClerk(false);
    setStep("IDLE");
    handleLookupByLot({
      lotNumber: lotNum,
      commodity: null,
      bags: null,
      issueType: "status_check"
    });
  };

  /* ---------- Call clerk ---------- */
  const handleCallClerk = () => {
    say(
      t("callingClerk"),
      "Calling the mandi clerk desk now. Please visit Counter 1."
    );
  };

  /* ---------- Derived UI state ---------- */

  let noticeMessage = "";
  if (!speech.recognitionSupported || speech.errorCode === "not-allowed") {
    noticeMessage = t("speechUnavailable");
  } else if (speech.missingVoice && lang !== "en-IN") {
    noticeMessage = t("voiceNotInstalled");
  }

  const micLabel = speech.isListening ? t("micListening") : t("micIdle");
  const micStatus = speech.isListening
    ? t("micListeningHint")
    : isThinking
      ? t("thinkingStatus")
      : speech.recognitionSupported
        ? t("micHint")
        : t("micHintUnavailable");

  const currentStage =
    step === "CONFIRM_INTENT" ||
    step === "CONFIRM_FOUND_LOT" ||
    step === "CONFIRM_MISMATCH" ||
    step === "MISMATCH_TICKET_OFFER" ||
    step === "DISPUTE_ASK_LOT" ||
    step === "FIND_LOT_BY_ATTRS" ||
    step === "DISPUTE_SUBTYPE" ||
    step === "DISPUTE_CONFIRM" ||
    step === "MISSING_DATA_OFFER"
      ? 2
      : statusInfo
        ? 3
        : 1;

  const chips = t("exampleChips");

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <div className="brand-row">
            <svg
              className="brand-emblem"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 2v20" />
              <path d="M7 7c2.5 0 5 2 5 5" />
              <path d="M17 7c-2.5 0-5 2-5 5" />
              <path d="M6 14c3 0 6 2 6 5" />
              <path d="M18 14c-3 0-6 2-6 5" />
            </svg>
            <h1 className="brand-title">MandiVaani</h1>
          </div>
          <span className="brand-sub">{t("headerSubtitle")}</span>
        </div>
        <div className="topbar-controls">
          <LanguagePill
            lang={lang}
            onChange={(nextLang) => {
              setLang(nextLang);
              setBannerDismissed(false);
            }}
          />
          <Link to="/clerk" className="staff-header-btn">
            {t("staffShort")}
          </Link>
        </div>
      </header>

      <main className="farmer-container">
        {/* Visual 3-step guide for farmers */}
        <nav className="stepper" aria-label={t("progressLabel")}>
          <div className={`step-pill ${currentStage === 1 ? "active" : currentStage > 1 ? "done" : ""}`}>
            <svg className="step-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <rect x="9" y="2" width="6" height="12" rx="3" />
              <path d="M5 10a7 7 0 0 0 14 0" />
            </svg>
            <span>{t("stepSpeak")}</span>
          </div>
          <div className={`step-pill ${currentStage === 2 ? "active" : currentStage > 2 ? "done" : ""}`}>
            <svg className="step-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>{t("stepConfirm")}</span>
          </div>
          <div className={`step-pill ${currentStage === 3 ? "active" : ""}`}>
            <svg className="step-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <polyline points="12 7 12 12 15 14" />
            </svg>
            <span>{t("stepStatus")}</span>
          </div>
        </nav>

        {noticeMessage && !bannerDismissed && (
          <div className="notice-banner" role="status">
            <span className="notice-text">{noticeMessage}</span>
            <button
              type="button"
              className="banner-dismiss"
              aria-label={t("dismissNotice")}
              onClick={() => setBannerDismissed(true)}
            >
              &times;
            </button>
          </div>
        )}

        <section className="mic-section" aria-label={t("stepSpeak")}>
          <MicButton
            isListening={speech.isListening}
            isThinking={isThinking}
            disabled={!speech.recognitionSupported}
            label={micLabel}
            statusText={micStatus}
            onClick={handleMicTap}
          />

          <div className="audio-controls">
            <button
              type="button"
              className="btn btn-tall"
              disabled={!speech.lastSpoken}
              onClick={speech.replay}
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
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
              <span>{t("replay")}</span>
            </button>

            <button
              type="button"
              className={`btn btn-tall ${speech.slowSpeech ? "btn-active-toggle" : ""}`}
              aria-pressed={speech.slowSpeech}
              onClick={() => speech.setSlowSpeech((s) => !s)}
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
                <circle cx="12" cy="12" r="9" />
                <polyline points="12 7 12 12 15 14" />
              </svg>
              <span>{speech.slowSpeech ? t("slowSpeechOn") : t("slowSpeechOff")}</span>
            </button>
          </div>

          {isDebugUiEnabled() && (
            <div className="debug-line" data-testid="intent-source">
              Intent: {intentSource}
              {modelProgress !== null ? ` (loading ${modelProgress}%)` : ""}
            </div>
          )}

          {isDebugUiEnabled() && speech.errorCode && (
            <div className="debug-line" data-testid="speech-debug">
              Speech debug: {speech.errorCode} (failures: {failureCount})
            </div>
          )}

          <div className="try-saying">
            <div className="try-header">
              <div className="card-label" style={{ marginBottom: 0 }}>
                {t("trySaying")}
              </div>
              <button
                type="button"
                className="link-subtle"
                onClick={() => setShowManualFallback((prev) => !prev)}
              >
                {showManualFallback ? t("hideKeypadType") : t("typeOrKeypad")}
              </button>
            </div>
            <div className="chip-list">
              {Array.isArray(chips) && chips.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  className="example-chip"
                  onClick={() => {
                    setFailureCount(0);
                    setStep("IDLE");
                    processTranscript(phrase);
                  }}
                >
                  <svg className="chip-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  <span>{phrase}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {transcript && (
          <section className="card card-transcript animate-in" aria-live="polite">
            <div className="card-label">{t("youSaid")}</div>
            <p className="big-text">{transcript}</p>
          </section>
        )}

        {replyText && (
          <section className="card card-reply animate-in" aria-live="polite" aria-atomic="true">
            <div className="card-label">
              <svg className="chat-speaker" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              </svg>
              <span>{t("mandivaaniLabel")}</span>
            </div>
            <p className="reply-text">{replyText}</p>
            {isDebugUiEnabled() && understoodInfo && (
              <div className="debug-line" data-testid="understood-line">
                {t("understoodPrefix")}: &ldquo;{understoodInfo.heard}&rdquo; | {understoodInfo.intent} | {understoodInfo.filters}
              </div>
            )}

            <ConfirmCard
              step={step === "CONFIRM_FOUND_LOT" ? "CONFIRM" : step}
              parsed={parsed}
              onYes={() => {
                if (step === "DISPUTE_CONFIRM" && disputeDraft) {
                  setConvGoal(null);
                  handleCreateDispute(disputeDraft.category);
                } else if (step === "CONFIRM_FOUND_LOT" && matchedLot) {
                  const lot = matchedLot;
                  setMatchedLot(null);
                  if (convGoal === "complaint") {
                    setDisputeDraft({ lotNumber: lot.lotNumber, category: null });
                    setParsed({
                      lotNumber: lot.lotNumber,
                      commodity: lot.commodity,
                      bags: lot.bags,
                      issueType: "dispute"
                    });
                    setStep("DISPUTE_SUBTYPE");
                    say(t("disputeQuestion"), "Is it about weight, rate or payment?");
                  } else {
                    setConvGoal(null);
                    showLotStatus(lot);
                  }
                } else if (step === "CONFIRM_INTENT" && pendingIntent) {
                  const { intent, extracted, text: origText } = pendingIntent;
                  setPendingIntent(null);
                  setFailureCount(0);
                  executeIntent(intent, extracted, origText);
                } else {
                  handleMismatchYes();
                }
              }}
              onNo={() => {
                if (step === "DISPUTE_CONFIRM") {
                  setDisputeDraft(null);
                  setStep("IDLE");
                  say(t("noQueryRaised"), "Okay, no query was raised.");
                } else if (step === "CONFIRM_FOUND_LOT") {
                  setMatchedLot(null);
                  setConvGoal(null);
                  setStep("IDLE");
                  say(
                    t("noLotHeard"),
                    "I could not hear a lot number. Please say your lot number, for example Lot 42."
                  );
                } else if (step === "CONFIRM_INTENT") {
                  setPendingIntent(null);
                  setStep("IDLE");
                  const nextFail = failureCount + 1;
                  setFailureCount(nextFail);
                  if (nextFail >= 2) {
                    setShowKeypad(true);
                    setShowCallClerk(true);
                    say(
                      t("speechFailedKeypad"),
                      "Sorry, I didn't catch that. Please enter your lot number on the keypad or call the clerk."
                    );
                  } else {
                    say(
                      t("slotFillPrompt"),
                      "Please tell me your lot number, or your crop and bags."
                    );
                  }
                } else {
                  handleMismatchNo();
                }
              }}
              onSelectDisputeType={handleSelectDisputeType}
              onRaiseQuery={handleRaiseMissingQuery}
              onRaiseMismatchTicket={handleRaiseMismatchTicket}
              onCallClerk={showCallClerk ? handleCallClerk : null}
            />
          </section>
        )}

        <StatusCard
          statusInfo={statusInfo}
          onSpeakClerkNote={(note) => speech.speak(note, note)}
        />

        {(showKeypad || showManualFallback || !speech.recognitionSupported) && (
          <Keypad onSubmit={handleKeypadSubmit} />
        )}

        {(showKeypad ||
          showManualFallback ||
          !speech.recognitionSupported ||
          speech.errorCode === "not-allowed") && (
          <section className="card animate-in" aria-label={t("typeLabel")}>
            <div className="card-label">{t("typeLabel")}</div>
            <form
              className="text-fallback"
              onSubmit={(e) => {
                e.preventDefault();
                if (!manualText.trim()) return;
                const val = manualText.trim();
                setManualText("");
                setFailureCount(0);
                setStep("IDLE");
                processTranscript(val);
              }}
            >
              <input
                type="text"
                className="text-input"
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder={t("typePlaceholder")}
              />
              <button type="submit" className="btn btn-primary btn-tall">
                {t("sendButton")}
              </button>
            </form>
          </section>
        )}

        <section className="card how-to-try" aria-label={t("howToTryTitle")}>
          <div className="try-header">
            <div className="card-label" style={{ marginBottom: 0 }}>
              {t("howToTryTitle")}
            </div>
          </div>
          <ol className="how-to-list">
            <li>{t("howToTryStep1")}</li>
            <li>{t("howToTryStep2")}</li>
            <li>{t("howToTryStep3")}</li>
          </ol>
        </section>
      </main>

      <footer className="farmer-footer">
        <Link to="/clerk" className="staff-link">
          {t("staffLogin")} &rarr;
        </Link>
      </footer>
    </>
  );
}
