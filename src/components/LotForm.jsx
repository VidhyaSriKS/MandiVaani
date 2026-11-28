import React, { useEffect, useRef, useState } from "react";

const EMPTY_FORM = {
  lotNumber: "",
  commodity: "turmeric",
  bags: "",
  weighmentStatus: "Pending",
  paymentStatus: "Pending",
  expectedPaymentDate: "",
  clerkNote: ""
};

export default function LotForm({ editingLot, formError, onSave, onClear }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const firstEditableRef = useRef(null);

  useEffect(() => {
    if (editingLot) {
      setForm({
        lotNumber: editingLot.lotNumber || "",
        commodity: editingLot.commodity || "turmeric",
        bags: String(editingLot.bags || ""),
        weighmentStatus: editingLot.weighmentStatus ?? "",
        paymentStatus: editingLot.paymentStatus ?? "",
        expectedPaymentDate: editingLot.expectedPaymentDate || "",
        clerkNote: editingLot.clerkNote || ""
      });
      // Focus the first editable field without fighting smooth scroll
      setTimeout(() => {
        firstEditableRef.current?.focus({ preventScroll: true });
      }, 50);
    } else {
      setForm(EMPTY_FORM);
    }
  }, [editingLot]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.lotNumber.trim() || !form.bags) return;
    const ok = onSave(form);
    if (ok !== false) {
      setForm(EMPTY_FORM);
    }
  };

  return (
    <form className="lot-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <label className="form-field">
          <span>Lot Number *</span>
          <input
            type="text"
            required
            readOnly={Boolean(editingLot)}
            className={editingLot ? "input-readonly" : ""}
            value={form.lotNumber}
            onChange={handleChange("lotNumber")}
            placeholder="e.g. 17"
          />
        </label>

        <label className="form-field">
          <span>Commodity *</span>
          <select
            ref={firstEditableRef}
            value={form.commodity}
            onChange={handleChange("commodity")}
          >
            <option value="turmeric">turmeric</option>
            <option value="groundnut">groundnut</option>
            <option value="maize">maize</option>
          </select>
        </label>

        <label className="form-field">
          <span>Bags *</span>
          <input
            type="number"
            min="1"
            required
            value={form.bags}
            onChange={handleChange("bags")}
            placeholder="e.g. 25"
          />
        </label>

        <label className="form-field">
          <span>Weighment Status</span>
          <select value={form.weighmentStatus} onChange={handleChange("weighmentStatus")}>
            <option value="Pending">Pending</option>
            <option value="Done">Done</option>
            <option value="">(Empty / Not updated)</option>
          </select>
        </label>

        <label className="form-field">
          <span>Payment Status</span>
          <select value={form.paymentStatus} onChange={handleChange("paymentStatus")}>
            <option value="Pending">Pending</option>
            <option value="Paid">Paid</option>
            <option value="">(Empty / Not updated)</option>
          </select>
        </label>

        <label className="form-field">
          <span>Expected Payment Date</span>
          <input
            type="text"
            value={form.expectedPaymentDate}
            onChange={handleChange("expectedPaymentDate")}
            placeholder="e.g. 2026-11-28"
          />
        </label>

        <label className="form-field form-field-wide">
          <span>Clerk Note</span>
          <input
            type="text"
            value={form.clerkNote}
            onChange={handleChange("clerkNote")}
            placeholder="Optional note"
          />
        </label>
      </div>

      <div className="action-row">
        <button type="submit" className="btn btn-primary btn-tall">
          Save Lot
        </button>
        <button
          type="button"
          className="btn btn-tall"
          onClick={() => {
            setForm(EMPTY_FORM);
            onClear();
          }}
        >
          {editingLot ? "Cancel" : "Clear"}
        </button>
      </div>
      {formError && <p className="error-text">{formError}</p>}
    </form>
  );
}
