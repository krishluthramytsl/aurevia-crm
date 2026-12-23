import assert from "node:assert";
import { scoreProfile, TRUST_REVIEW_THRESHOLD } from "./trust.ts";

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

test("complete plausible profile scores 100, no flags", () => {
  const r = scoreProfile({ name: "Asha Rao", email: "asha@example.com", contact: "9876543210", domain: "Java" });
  assert.equal(r.score, 100);
  assert.deepEqual(r.flags, []);
});

test("disposable email domain flagged and penalised", () => {
  const r = scoreProfile({ name: "Asha Rao", email: "x@mailinator.com", contact: "9876543210", domain: "Java" });
  assert.ok(r.flags.includes("Disposable email domain"));
  assert.equal(r.score, 70);
});

test("empty profile scores low and flags each gap", () => {
  const r = scoreProfile({});
  assert.ok(r.score < TRUST_REVIEW_THRESHOLD);
  assert.ok(r.flags.includes("No email"));
  assert.ok(r.flags.includes("No name"));
  assert.ok(r.flags.includes("No phone"));
});

test("malformed email flagged", () => {
  const r = scoreProfile({ name: "Asha Rao", email: "not-an-email", contact: "9876543210", domain: "Java" });
  assert.ok(r.flags.includes("Email malformed"));
});

test("repeated-digit phone flagged", () => {
  const r = scoreProfile({ name: "Asha Rao", email: "asha@example.com", contact: "1111111111", domain: "Java" });
  assert.ok(r.flags.includes("Phone is a repeated digit"));
});

test("all-digit name flagged", () => {
  const r = scoreProfile({ name: "12345", email: "asha@example.com", contact: "9876543210", domain: "Java" });
  assert.ok(r.flags.includes("Name is all digits"));
});

test("score never negative", () => {
  const r = scoreProfile({ name: "", email: "x@mailinator.com", contact: "1", domain: "" });
  assert.ok(r.score >= 0);
});

console.log(`\n${passed} passed`);
