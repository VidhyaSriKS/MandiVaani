import React from "react";

const LANG_OPTIONS = [
  { code: "ta-IN", label: "தமிழ்" },
  { code: "hi-IN", label: "हिंदी" },
  { code: "en-IN", label: "EN" }
];

export default function LanguagePill({ lang, onChange }) {
  return (
    <div className="lang-pill" role="group" aria-label="Select language">
      {LANG_OPTIONS.map((opt, idx) => (
        <React.Fragment key={opt.code}>
          {idx > 0 && (
            <span className="lang-sep" aria-hidden="true">
              |
            </span>
          )}
          <button
            type="button"
            className={`lang-opt ${lang === opt.code ? "active" : ""}`}
            onClick={() => onChange(opt.code)}
            aria-pressed={lang === opt.code}
          >
            {opt.label}
          </button>
        </React.Fragment>
      ))}
    </div>
  );
}
