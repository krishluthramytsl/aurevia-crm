"use client";
import { useState } from "react";
import { computeGst } from "@/lib/tax";

const inr = (n: number) =>
  "₹" + Math.round(n).toLocaleString("en-IN");

export function FeeEstimator() {
  // Permanent placement: fee = % of annual CTC.
  const [ctc, setCtc] = useState(1200000);
  const [feePct, setFeePct] = useState(8.33);
  const [interState, setInterState] = useState(false);

  const fee = Math.max(0, ctc) * Math.max(0, feePct) / 100;
  const gst = computeGst(fee, interState);

  // Contract margin: (bill − pay) per month × months.
  const [bill, setBill] = useState(1500);
  const [pay, setPay] = useState(1100);
  const [hours, setHours] = useState(160);
  const [months, setMonths] = useState(12);
  const marginMonthly = Math.max(0, bill - pay) * Math.max(0, hours);
  const marginTotal = marginMonthly * Math.max(0, months);

  return (
    <>
      <section className="panel">
        <h2>Permanent placement fee</h2>
        <div className="form two">
          <label>
            Annual CTC (₹)
            <input type="number" min={0} step={10000} value={ctc} onChange={(e) => setCtc(+e.target.value)} />
          </label>
          <label>
            Fee %
            <input type="number" min={0} max={100} step={0.01} value={feePct} onChange={(e) => setFeePct(+e.target.value)} />
          </label>
          <label style={{ gridColumn: "1 / -1", flexDirection: "row", alignItems: "center", gap: "0.5rem", display: "flex" }}>
            <input type="checkbox" checked={interState} onChange={(e) => setInterState(e.target.checked)} />
            Inter-state (IGST) — otherwise CGST + SGST
          </label>
        </div>
        <div className="metric-grid" style={{ marginTop: "1rem" }}>
          <div className="metric"><p className="label">Fee</p><p className="value">{inr(fee)}</p></div>
          {interState ? (
            <div className="metric"><p className="label">IGST (18%)</p><p className="value" style={{ fontSize: "1.6rem" }}>{inr(gst.igst)}</p></div>
          ) : (
            <>
              <div className="metric"><p className="label">CGST (9%)</p><p className="value" style={{ fontSize: "1.6rem" }}>{inr(gst.cgst)}</p></div>
              <div className="metric"><p className="label">SGST (9%)</p><p className="value" style={{ fontSize: "1.6rem" }}>{inr(gst.sgst)}</p></div>
            </>
          )}
          <div className="metric"><p className="label">Invoice total</p><p className="value">{inr(gst.total)}</p></div>
        </div>
      </section>

      <section className="panel">
        <h2>Contract margin</h2>
        <div className="form two">
          <label>Bill rate (₹/hr)<input type="number" min={0} step={10} value={bill} onChange={(e) => setBill(+e.target.value)} /></label>
          <label>Pay rate (₹/hr)<input type="number" min={0} step={10} value={pay} onChange={(e) => setPay(+e.target.value)} /></label>
          <label>Hours / month<input type="number" min={0} step={1} value={hours} onChange={(e) => setHours(+e.target.value)} /></label>
          <label>Months<input type="number" min={0} step={1} value={months} onChange={(e) => setMonths(+e.target.value)} /></label>
        </div>
        <div className="metric-grid" style={{ marginTop: "1rem" }}>
          <div className="metric"><p className="label">Margin / month</p><p className="value" style={{ fontSize: "1.6rem" }}>{inr(marginMonthly)}</p></div>
          <div className="metric"><p className="label">Margin / hr</p><p className="value" style={{ fontSize: "1.6rem" }}>{inr(Math.max(0, bill - pay))}</p></div>
          <div className="metric"><p className="label">Total margin</p><p className="value">{inr(marginTotal)}</p></div>
        </div>
      </section>

      <p style={{ opacity: 0.7, fontSize: "0.85rem" }}>Indicative only. GST 18% on the fee; confirm rates and TDS with a CA before invoicing.</p>
    </>
  );
}
