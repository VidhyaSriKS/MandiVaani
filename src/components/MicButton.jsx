import React from "react";

/**
 * Large circular microphone button with layered ring, glow, and label below.
 */
export default function MicButton({
  isListening,
  isThinking = false,
  disabled,
  label,
  statusText,
  onClick
}) {
  const ringState = isListening ? "listening" : isThinking ? "thinking" : "";

  return (
    <div className="mic-wrap">
      <div className={`mic-ring ${ringState}`}>
        <button
          type="button"
          className={`mic-btn ${ringState}`}
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
        >
          <svg
            className="mic-svg"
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
        </button>
      </div>

      {/* Label rendered below the circle so text never overflows */}
      <div className="mic-label">{label}</div>
      <div className="mic-status">
        {isListening && (
          <span className="eq-bars" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        )}
        <span>{statusText}</span>
      </div>
    </div>
  );
}
