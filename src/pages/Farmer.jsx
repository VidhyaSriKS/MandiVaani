import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../i18n/useI18n.js";
import LanguagePill from "../components/LanguagePill.jsx";
import MicButton from "../components/MicButton.jsx";
import ConfirmCard from "../components/ConfirmCard.jsx";
import StatusCard from "../components/StatusCard.jsx";
import Keypad from "../components/Keypad.jsx";
import { useSpeech } from "../hooks/useSpeech.js";
import { isEmbeddingIntentEnabled } from "../config/featureFlags.js";
import { classifyWithFallback, initEmbeddingClassifier } from "../lib/embeddingIntent.js";
import { evaluateFarmerQuery } from "../lib/farmerLookup.js";
import { parseUtterance } from "../lib/parseUtterance.js";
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
  const [pendingIntent, setPendingIntent] = useState(null);
  const [intentSource, setIntentSource] = useState("rules");
  const [modelProgress, setModelProgress] = useState(null);
  const [transcript, setTranscript] = useState("");
  const [replyText, setReplyText] = useState("");
  const [statusInfo, setStatusInfo] = useState(null);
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
      ticketNote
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

  /* ---------- Dispute ticket (only after user selects category) ---------- */
  const handleCreateDispute = (category) => {
    const lotRecord = getLot(parsed.lotNumber);
    const commodity = lotRecord ? lotRecord.commodity : parsed.commodity || "unknown";
    const bags = lotRecord ? lotRecord.bags : parsed.bags !== null ? parsed.bags : "-";

    const ticket = createTicket({
      lotNumber: parsed.lotNumber,
      commodity,
      issueType: `Dispute - ${category}`,
      isDispute: true
    });

    const translatedCategory =
      category === "Weight"
        ? t("disputeWeight")
        : category === "Rate"
          ? t("disputeRate")
          : t("disputePayment");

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
      switch_language: t("intentSwitchLanguage")
    };
    return map[intent] || t("intentStatus");
  };

  /* ---------- Execute a confirmed/high-confidence intent ---------- */
  const executeIntent = (intent, extracted, rawText) => {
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
      const lower = text.toLowerCase();
      if (/weight|weigh|எடை|वजन/i.test(lower)) handleCreateDispute("Weight");
      else if (/rate|price|விலை|भाव|रेट/i.test(lower)) handleCreateDispute("Rate");
      else if (/payment|money|pay|பணம்|पैसा|भुगतान/i.test(lower)) handleCreateDispute("Payment");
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

    // Offline NLU: extract slots via rules/fuzzy; classify intent via optional model or rules fallback
    const extracted = parseUtterance(text);
    const { intent, confidence, source } = await classifyWithFallback(text);
    setIntentSource(source);

    if (confidence >= 0.75) {
      setFailureCount(0);
      executeIntent(intent, extracted, text);
      return;
    }

    if (confidence >= 0.45) {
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
        setFailureCount(0);
        processTranscript(text);
      },
      onFailure: (code) => {
        if (code === "unsupported" || code === "not-allowed") {
          setShowKeypad(true);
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

  /* ---------- Keypad lot submission (direct lookup, read-only) ---------- */
  const handleKeypadSubmit = (lotNum) => {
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
    : speech.recognitionSupported
      ? t("micHint")
      : t("micHintUnavailable");

  const currentStage =
    step === "CONFIRM_INTENT" ||
    step === "CONFIRM_MISMATCH" ||
    step === "MISMATCH_TICKET_OFFER" ||
    step === "DISPUTE_SUBTYPE" ||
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
        <LanguagePill
          lang={lang}
          onChange={(nextLang) => {
            setLang(nextLang);
            setBannerDismissed(false);
          }}
        />
      </header>

      <main className="farmer-container">
        {/* Visual 3-step guide for farmers */}
        <nav className="stepper" aria-label={t("progressLabel")}>
          <div className={`step-pill ${currentStage === 1 ? "active" : currentStage > 1 ? "done" : ""}`}>
            {t("stepSpeak")}
          </div>
          <div className={`step-pill ${currentStage === 2 ? "active" : currentStage > 2 ? "done" : ""}`}>
            {t("stepConfirm")}
          </div>
          <div className={`step-pill ${currentStage === 3 ? "active" : ""}`}>
            {t("stepStatus")}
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

          <div className="debug-line" data-testid="intent-source">
            Intent: {intentSource}
            {modelProgress !== null ? ` (loading ${modelProgress}%)` : ""}
          </div>

          {speech.errorCode && (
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
                    setStep("IDLE");
                    processTranscript(phrase);
                  }}
                >
                  {phrase}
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
            <div className="card-label">{t("mandivaaniLabel")}</div>
            <p className="reply-text">{replyText}</p>

            <ConfirmCard
              step={step}
              parsed={parsed}
              onYes={() => {
                if (step === "CONFIRM_INTENT" && pendingIntent) {
                  const { intent, extracted, text: origText } = pendingIntent;
                  setPendingIntent(null);
                  setFailureCount(0);
                  executeIntent(intent, extracted, origText);
                } else {
                  handleMismatchYes();
                }
              }}
              onNo={() => {
                if (step === "CONFIRM_INTENT") {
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
              onSelectDisputeType={handleCreateDispute}
              onRaiseQuery={handleRaiseMissingQuery}
              onRaiseMismatchTicket={handleRaiseMismatchTicket}
              onCallClerk={showCallClerk ? handleCallClerk : null}
            />
          </section>
        )}

        <StatusCard statusInfo={statusInfo} />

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
      </main>

      <footer className="farmer-footer">
        <Link to="/clerk" className="staff-link">
          {t("staffLogin")}
        </Link>
      </footer>
    </>
  );
}
