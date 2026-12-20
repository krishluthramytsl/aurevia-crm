// Tests for the wording scanner. Run: node --experimental-strip-types lib/wording.test.mjs
import assert from "node:assert/strict";
import { scanWording } from "./wording.ts";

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

test("flags masculine-coded terms", () => {
  const f = scanWording("We want a rockstar ninja developer");
  const terms = f.map((x) => x.term);
  assert.ok(terms.includes("rockstar"));
  assert.ok(terms.includes("ninja"));
});

test("flags age signals", () => {
  const f = scanWording("Looking for a young, energetic digital native");
  const terms = f.map((x) => x.term);
  assert.ok(terms.includes("young"));
  assert.ok(terms.includes("energetic"));
  assert.ok(terms.includes("digital native"));
});

test("whole-word only, no false positive inside words", () => {
  const f = scanWording("The theatre usher shepherded guests");
  // "her"/"she"/"he" must not match inside usher/shepherded/theatre
  assert.deepEqual(f, []);
});

test("clean text returns nothing", () => {
  const f = scanWording("We are hiring an experienced engineer to build our platform.");
  assert.deepEqual(f, []);
});

test("each term reported once", () => {
  const f = scanWording("rockstar rockstar rockstar");
  assert.equal(f.filter((x) => x.term === "rockstar").length, 1);
});

test("every finding carries a suggestion", () => {
  const f = scanWording("aggressive salesman wanted");
  assert.ok(f.length >= 2);
  assert.ok(f.every((x) => x.suggestion.length > 0));
});

console.log(`wording scanner: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
