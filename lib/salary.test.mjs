import assert from "node:assert/strict";
import test from "node:test";
import { parseSalary, formatAnnualInr, salaryOverlaps } from "./salary.ts";

test("LPA range", () => {
  const r = parseSalary("8-12 LPA");
  assert.equal(r.annualMin, 800000);
  assert.equal(r.annualMax, 1200000);
  assert.equal(r.period, "annual");
});

test("single LPA", () => {
  const r = parseSalary("12 LPA");
  assert.equal(r.annualMin, 1200000);
  assert.equal(r.annualMax, 1200000);
});

test("lakh words", () => {
  const r = parseSalary("Rs 6 lakh to 9 lakhs per annum");
  assert.equal(r.annualMin, 600000);
  assert.equal(r.annualMax, 900000);
  assert.equal(r.period, "annual");
});

test("crore", () => {
  const r = parseSalary("1.2 crore p.a.");
  assert.equal(r.annualMin, 12000000);
});

test("monthly converts to annual", () => {
  const r = parseSalary("₹50,000 per month");
  assert.equal(r.annualMin, 600000);
  assert.equal(r.period, "monthly");
});

test("k suffix", () => {
  const r = parseSalary("40k-60k a month");
  assert.equal(r.annualMin, 480000);
  assert.equal(r.annualMax, 720000);
});

test("no number", () => {
  const r = parseSalary("negotiable");
  assert.equal(r.annualMin, null);
  assert.equal(r.annualMax, null);
});

test("format", () => {
  assert.equal(formatAnnualInr(1850000), "₹18.5 LPA");
  assert.equal(formatAnnualInr(900000), "₹9 LPA");
  assert.equal(formatAnnualInr(0), "—");
  assert.equal(formatAnnualInr(null), "—");
});

test("overlap", () => {
  assert.equal(salaryOverlaps({ annualMin: 800000, annualMax: 1200000 }, { annualMin: 1000000, annualMax: 1500000 }), true);
  assert.equal(salaryOverlaps({ annualMin: 800000, annualMax: 900000 }, { annualMin: 1000000, annualMax: 1500000 }), false);
  assert.equal(salaryOverlaps({ annualMin: null, annualMax: null }, { annualMin: 1000000, annualMax: 1500000 }), true);
});
