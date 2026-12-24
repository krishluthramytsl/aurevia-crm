import assert from "node:assert/strict";
import test from "node:test";
import { canonicalSkill, parseSkills, matchSkills } from "./skills.ts";

test("canonicalise aliases", () => {
  assert.equal(canonicalSkill("JS"), "javascript");
  assert.equal(canonicalSkill(" ReactJS "), "react");
  assert.equal(canonicalSkill("k8s"), "kubernetes");
  assert.equal(canonicalSkill("Rust"), "rust"); // passthrough
});

test("parse + dedupe", () => {
  assert.deepEqual(parseSkills("JS, TypeScript | reactjs"), ["javascript", "typescript", "react"]);
  assert.deepEqual(parseSkills("python\npy, Python"), ["python"]);
  assert.deepEqual(parseSkills(""), []);
});

test("match scoring", () => {
  const r = matchSkills("js, react, node", "javascript, react, go");
  assert.equal(r.score, 67); // 2 of 3
  assert.deepEqual(r.matched.sort(), ["javascript", "react"]);
  assert.deepEqual(r.missing, ["go"]);
  assert.deepEqual(r.extra, ["node.js"]);
});

test("empty requirement scores 0", () => {
  assert.equal(matchSkills("js", "").score, 0);
});

test("full match = 100", () => {
  assert.equal(matchSkills("python, aws", "py, amazon web services").score, 100);
});
