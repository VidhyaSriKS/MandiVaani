import React, { useState } from "react";
import { useI18n } from "../i18n/useI18n.js";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * On-screen number keypad for entering a lot number.
 * Labels (Clear, OK, heading) are translated via i18n.
 */
export default function Keypad({ onSubmit }) {
  const { t } = useI18n();
  const [value, setValue] = useState("");

  const handleDigit = (digit) => {
    if (value.length < 4) {
      setValue((prev) => prev + digit);
    }
  };

  const handleOk = () => {
    if (!value) return;
    const lot = value;
    setValue("");
    onSubmit(lot);
  };

  return (
    <section className="card" aria-label={t("keypadLabel")}>
      <div className="card-label">{t("keypadLabel")}</div>
      <div className="keypad-display">{value || "_"}</div>
      <div className="keypad-grid">
        {KEYS.map((k) => (
          <button key={k} type="button" className="keypad-btn" onClick={() => handleDigit(k)}>
            {k}
          </button>
        ))}
        <button
          type="button"
          className="keypad-btn keypad-btn-clear"
          onClick={() => setValue("")}
        >
          {t("keypadClear")}
        </button>
        <button type="button" className="keypad-btn" onClick={() => handleDigit("0")}>
          0
        </button>
        <button type="button" className="keypad-btn keypad-btn-ok" onClick={handleOk}>
          {t("keypadOk")}
        </button>
      </div>
    </section>
  );
}
