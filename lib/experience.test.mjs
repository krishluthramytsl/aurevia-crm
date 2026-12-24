import assert from "node:assert/strict";
import test from "node:test";
import { parseExperience, meetsExperience, formatMonths } from "./experience.ts";

test("fresher", () => {
  const r = parseExperience("Fresher");
  assert.equal(r.fresher, true);
  assert.equal(r.minMonths, 0);
});

test("single years", () => {
  const r = parseExperience("5 years");
  assert.equal(r.minMonths, 60);
  assert.equal(r.maxMonths, 60);
});

test("range", () => {
  const r = parseExperience("3-5 yrs");
  assert.equal(r.minMonths, 36);
  assert.equal(r.maxMonths, 60);
});

test("open-ended plus", () => {
  const r = parseExperience("5+ years");
  assert.equal(r.minMonths, 60);
  assert.equal(r.maxMonths, null);
});

test("years and months", () => {
  const r = parseExperience("2 yrs 6 mo");
  assert.equal(r.minMonths, 30);
});

test("no number", () => {
  const r = parseExperience("some experience");
  assert.equal(r.minMonths, null);
});

test("meetsExperience", () => {
  assert.equal(meetsExperience(72, parseExperience("5+ years")), true);
  assert.equal(meetsExperience(48, parseExperience("5+ years")), false);
  assert.equal(meetsExperience(0, parseExperience("open")), true); // no requirement
});

test("formatMonths", () => {
  assert.equal(formatMonths(0), "Fresher");
  assert.equal(formatMonths(66), "5y 6mo");
  assert.equal(formatMonths(12), "1y");
  assert.equal(formatMonths(null), "—");
});
