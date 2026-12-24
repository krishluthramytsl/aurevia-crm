import assert from "node:assert/strict";
import test from "node:test";
import { scoreJobPosting, shouldHoldForReview, SCAM_HOLD_THRESHOLD } from "./scam.ts";

test("clean posting scores low", () => {
  const r = scoreJobPosting({
    title: "Senior Backend Engineer",
    description: "Join our platform team. Competitive salary, hybrid in Bengaluru.",
    contactEmail: "jobs@acme.co",
    minRate: 1800000,
    maxRate: 2600000,
  });
  assert.equal(r.risk, "low");
  assert.equal(r.signals.length, 0);
  assert.equal(shouldHoldForReview({ title: "x", description: "y" }), false);
});

test("registration fee is high risk + held", () => {
  const r = scoreJobPosting({
    title: "Data entry work from home",
    description: "Pay a refundable registration fee of Rs 1500 to start. Immediate joining.",
  });
  assert.equal(r.risk, "high");
  assert.ok(r.score >= SCAM_HOLD_THRESHOLD);
  assert.ok(r.signals.some((s) => s.code === "fee"));
  assert.equal(shouldHoldForReview(r.signals ? {
    title: "Data entry work from home",
    description: "Pay a refundable registration fee of Rs 1500 to start.",
  } : {}), true);
});

test("personal email + urgency = medium", () => {
  const r = scoreJobPosting({
    title: "Marketing exec",
    description: "Urgent joining required for our growing team.",
    contactEmail: "hr.recruiter@gmail.com",
  });
  assert.equal(r.risk, "medium"); // 15 (email) + 12 (urgency) = 27
  assert.ok(r.signals.some((s) => s.code === "email"));
});

test("implausible pay flagged", () => {
  const r = scoreJobPosting({
    title: "Easy online job",
    description: "Work from home.",
    minRate: 0,
    maxRate: 900000,
  });
  assert.ok(r.signals.some((s) => s.code === "pay"));
});

test("score clamps at 100", () => {
  const r = scoreJobPosting({
    title: "Earn Rs 50000 weekly",
    description:
      "Pay registration fee. Security deposit refundable. Training fee applies. " +
      "Contact on WhatsApp. No experience needed. Urgent joining. Limited seats.",
    contactEmail: "x@yahoo.in",
    maxRate: 9000000,
  });
  assert.equal(r.score, 100);
  assert.equal(r.risk, "high");
});
