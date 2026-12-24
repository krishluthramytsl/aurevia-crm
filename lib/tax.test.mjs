import assert from "node:assert/strict";
import test from "node:test";
import { computeGst, computeTds, GST_RATE, TDS_THRESHOLDS } from "./tax.ts";

test("GST intra-state splits CGST/SGST", () => {
  const r = computeGst(100000, false);
  assert.equal(r.cgst, 9000);
  assert.equal(r.sgst, 9000);
  assert.equal(r.igst, 0);
  assert.equal(r.total, 118000);
  assert.equal(GST_RATE, 0.18);
});

test("GST inter-state uses IGST", () => {
  const r = computeGst(100000, true);
  assert.equal(r.igst, 18000);
  assert.equal(r.cgst, 0);
  assert.equal(r.total, 118000);
});

test("194C individual 1%", () => {
  const r = computeTds({ section: "194C", amount: 200000, payeeType: "individual_huf" });
  assert.equal(r.rate, 0.01);
  assert.equal(r.tds, 2000);
  assert.equal(r.net, 198000);
  assert.equal(r.deducted, true);
});

test("194C company 2%", () => {
  const r = computeTds({ section: "194C", amount: 200000, payeeType: "other" });
  assert.equal(r.rate, 0.02);
  assert.equal(r.tds, 4000);
});

test("194J professional 10%", () => {
  const r = computeTds({ section: "194J_professional", amount: 50000 });
  assert.equal(r.rate, 0.1);
  assert.equal(r.tds, 5000);
});

test("no PAN forces 20%", () => {
  const r = computeTds({ section: "194J_professional", amount: 50000, hasPan: false });
  assert.equal(r.rate, 0.2);
  assert.equal(r.tds, 10000);
});

test("below threshold: no deduction", () => {
  const r = computeTds({ section: "194J_professional", amount: 20000 });
  assert.equal(r.deducted, false);
  assert.equal(r.tds, 0);
  assert.equal(r.net, 20000);
  assert.equal(TDS_THRESHOLDS["194J_professional"], 30000);
});

test("threshold crossed by aggregate", () => {
  const r = computeTds({ section: "194C", amount: 40000, annualPaidSoFar: 70000 });
  assert.equal(r.deducted, true); // 70000+40000 > 100000
  assert.equal(r.tds, 800); // 2% of 40000 (default other)
});
