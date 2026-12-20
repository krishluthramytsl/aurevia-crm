// Unit tests for the match engine. Run: node lib/match.test.mjs
// Pure logic, no DB. Uses node:assert + a tiny runner (no test framework dep).
import assert from "node:assert/strict";
import { tokenize, scoreMatch, skillGaps } from "./match.ts";

let pass = 0;
let fail = 0;
function test(name, fn) {
  try {
    fn();
    pass += 1;
  } catch (err) {
    fail += 1;
    console.error(`FAIL: ${name}\n  ${err.message}`);
  }
}

test("tokenize drops stopwords and short tokens", () => {
  const t = tokenize("The Senior React Developer with Node");
  assert.ok(t.has("senior"));
  assert.ok(t.has("react"));
  assert.ok(t.has("node"));
  assert.ok(!t.has("the"));
  assert.ok(!t.has("with"));
});

test("perfect domain overlap scores high and lists auth", () => {
  const job = { title: "React Developer", description: "react node typescript", location: null };
  const r = scoreMatch(job, { domain: "react node typescript", visa_status: "H1B" });
  assert.ok(r.score >= 70, `expected >=70, got ${r.score}`);
  assert.ok(r.score <= 100);
  assert.ok(r.reasons.some((x) => /skill term/.test(x)));
  assert.ok(r.reasons.some((x) => /authorisation/.test(x)));
});

test("no overlap scores low", () => {
  const job = { title: "Nurse", description: "patient care hospital", location: null };
  const r = scoreMatch(job, { domain: "react node", visa_status: null });
  assert.equal(r.score, 0);
  assert.deepEqual(r.reasons, ["No overlapping signals"]);
});

test("remote adds points without candidate location", () => {
  const job = { title: "Dev", description: "react", location: "Remote" };
  const r = scoreMatch(job, { domain: "react", visa_status: null });
  assert.ok(r.reasons.some((x) => /remote/i.test(x)));
});

test("score is bounded to 100", () => {
  const job = { title: "a", description: "react", location: "Remote India" };
  const r = scoreMatch(job, { domain: "react", visa_status: "GC", location: "India" });
  assert.ok(r.score <= 100);
});

test("skillGaps lists uncovered job terms, not numbers", () => {
  const job = { title: "React Developer 5", description: "react kubernetes", location: null };
  const gaps = skillGaps(job, { domain: "react", visa_status: null });
  assert.ok(gaps.includes("kubernetes"));
  assert.ok(gaps.includes("developer"));
  assert.ok(!gaps.includes("react"));
  assert.ok(!gaps.includes("5"));
});

console.log(`match engine: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
