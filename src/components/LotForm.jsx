import React, { useEffect, useRef, useState } from "react";

const EMPTY_FORM = {
  lotNumber: "",
  commodity: "",
  bags: "",
  weighmentStatus: "Pending",
  paymentStatus: "Pending",
  expectedPaymentDate: "",
  clerkNote: ""
};

function toLocalIsoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function LotForm({
  editingLot,
  draftValues = null,
  highlightedFields = [],
  formError,
  onSave,
  onClear
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [touched, setTouched] = useState({});
  const firstEditableRef = useRef(null);

  useEffect(() => {
    setTouched({});
    if (draftValues) {
      setForm({
        lotNumber: draftValues.lotNumber || "",
        commodity: draftValues.commodity || "",
        bags:
          draftValues.bags !== undefined && draftValues.bags !== null
            ? String(draftValues.bags)
            : "",
        weighmentStatus: draftValues.weighmentStatus || "Pending",
        paymentStatus: draftValues.paymentStatus || "Pending",
        expectedPaymentDate: draftValues.expectedPaymentDate || "",
        clerkNote: draftValues.clerkNote || ""
      });
    } else if (editingLot) {
      setForm({
        lotNumber: editingLot.lotNumber || "",
        commodity: editingLot.commodity || "",
        bags: String(editingLot.bags || ""),
        weighmentStatus: editingLot.weighmentStatus ?? "",
        paymentStatus: editingLot.paymentStatus ?? "",
        expectedPaymentDate: editingLot.expectedPaymentDate || "",
        clerkNote: editingLot.clerkNote || ""
      });
      setTimeout(() => {
        firstEditableRef.current?.focus({ preventScroll: true });
      }, 50);
    } else {
      setForm(EMPTY_FORM);
    }
  }, [editingLot, draftValues]);

  const handleChange = (field) => (e) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const setField = (field, value) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setForm((prev) => ({
      ...prev,
      [field]: value,
      ...(field === "paymentStatus" && value === "Paid" ? { expectedPaymentDate: "" } : {})
    }));
  };

  const isPaid = form.paymentStatus === "Paid";

  // Inline validation messages
  const lotTrim = String(form.lotNumber || "").trim();
  const lotInlineError =
    touched.lotNumber && !/^[1-9]\d*$/.test(lotTrim)
      ? "Enter a positive whole lot number."
      : "";

  const bagsNum = Number(form.bags);
  const bagsInlineError =
    touched.bags &&
    (form.bags === "" || !Number.isInteger(bagsNum) || bagsNum <= 0)
      ? "Enter a positive whole number of bags."
      : "";

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched({ lotNumber: true, commodity: true, bags: true });
    const ok = onSave(form);
    if (ok !== false) {
      setForm(EMPTY_FORM);
      setTouched({});
    }
  };

  const hl = (field) => (highlightedFields.includes(field) ? "field-voice-filled" : "");

  // Live 1-sentence preview of current form values
  const previewParts = [
    lotTrim ? `Lot ${lotTrim}` : "No lot number",
    form.commodity || "commodity not selected",
    form.bags ? `${form.bags} bags` : "bags not entered",
    `weighment ${form.weighmentStatus || "not set"}`,
    `payment ${form.paymentStatus || "not set"}`
  ];
  if (form.expectedPaymentDate) {
    previewParts.push(`expected ${form.expectedPaymentDate}`);
  }
  const previewSentence = `${previewParts.join(" · ")}.`;

  return (
    <form className="lot-form" onSubmit={handleSubmit}>
      {/* Section 1: Lot details */}
      <fieldset className="form-section">
        <legend className="form-section-title">Lot details</legend>
        <div className="form-grid">
          <label className={`form-field ${hl("lotNumber")}`}>
            <span>Lot Number *</span>
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              readOnly={Boolean(editingLot)}
              className={editingLot ? "input-readonly" : ""}
              value={form.lotNumber}
              onChange={handleChange("lotNumber")}
              placeholder="e.g. 17"
            />
            {lotInlineError && <span className="field-inline-error">{lotInlineError}</span>}
          </label>

          <label className={`form-field ${hl("commodity")}`}>
            <span>Commodity *</span>
            <select
              ref={firstEditableRef}
              value={form.commodity}
              onChange={handleChange("commodity")}
            >
              <option value="">Select commodity</option>
              <option value="turmeric">turmeric</option>
              <option value="groundnut">groundnut</option>
              <option value="maize">maize</option>
            </select>
          </label>

          <label className={`form-field ${hl("bags")}`}>
            <span>Bags *</span>
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={form.bags}
              onChange={handleChange("bags")}
              placeholder="e.g. 25"
            />
            {bagsInlineError && <span className="field-inline-error">{bagsInlineError}</span>}
          </label>
        </div>
      </fieldset>

      {/* Section 2: Status */}
      <fieldset className="form-section">
        <legend className="form-section-title">Status</legend>
        <div className="form-grid">
          <div className={`form-field ${hl("weighmentStatus")}`}>
            <span>Weighment Status</span>
            <div className="seg-toggle" role="group" aria-label="Weighment Status">
              {["Pending", "Done"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={form.weighmentStatus === opt}
                  className={`seg-btn ${form.weighmentStatus === opt ? "active" : ""}`}
                  onClick={() => setField("weighmentStatus", opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className={`form-field ${hl("paymentStatus")}`}>
            <span>Payment Status</span>
            <div className="seg-toggle" role="group" aria-label="Payment Status">
              {["Pending", "Paid"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={form.paymentStatus === opt}
                  className={`seg-btn ${form.paymentStatus === opt ? "active" : ""}`}
                  onClick={() => setField("paymentStatus", opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className={`form-field ${hl("expectedPaymentDate")}`}>
            <span>Expected Payment Date</span>
            <input
              type="date"
              aria-label="Expected Payment Date"
              value={isPaid ? "" : form.expectedPaymentDate}
              disabled={isPaid}
              onChange={handleChange("expectedPaymentDate")}
            />
            {isPaid ? (
              <span className="field-hint">Not applicable when payment is Paid.</span>
            ) : (
              <div className="date-quick-row">
                <button
                  type="button"
                  className="btn-quick"
                  onClick={() => setField("expectedPaymentDate", toLocalIsoDate(0))}
                >
                  Today
                </button>
                <button
                  type="button"
                  className="btn-quick"
                  onClick={() => setField("expectedPaymentDate", toLocalIsoDate(1))}
                >
                  Tomorrow
                </button>
                <button
                  type="button"
                  className="btn-quick"
                  onClick={() => setField("expectedPaymentDate", "")}
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        </div>
      </fieldset>

      {/* Section 3: Note */}
      <fieldset className="form-section">
        <legend className="form-section-title">Note</legend>
        <label className={`form-field form-field-wide ${hl("clerkNote")}`}>
          <span>Clerk Note</span>
          <input
            type="text"
            value={form.clerkNote}
            onChange={handleChange("clerkNote")}
            placeholder="Optional note"
          />
        </label>
      </fieldset>

      {/* Live preview line */}
      <p className="form-live-preview" aria-live="polite">
        <strong>Preview:</strong> {previewSentence}
      </p>

      <div className="action-row">
        <button type="submit" className="btn btn-primary btn-tall">
          Save Lot
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-tall"
          onClick={() => {
            setForm(EMPTY_FORM);
            setTouched({});
            onClear();
          }}
        >
          {editingLot || draftValues ? "Cancel" : "Clear"}
        </button>
      </div>
      {formError && <p className="error-text">{formError}</p>}
    </form>
  );
}
