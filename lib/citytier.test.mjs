import assert from "node:assert";
import { cityTier, TIER_LABEL } from "./citytier.ts";

let passed = 0;
function test(name, fn) { fn(); passed++; console.log(`ok - ${name}`); }

test("remote beats everything", () => {
  assert.equal(cityTier("Remote (India)"), "remote");
  assert.equal(cityTier("Work from home"), "remote");
});

test("metros classified", () => {
  assert.equal(cityTier("Bengaluru, Karnataka"), "metro");
  assert.equal(cityTier("Mumbai"), "metro");
  assert.equal(cityTier("Gurugram"), "metro");
});

test("tier-1 cities classified", () => {
  assert.equal(cityTier("Indore, MP"), "tier1");
  assert.equal(cityTier("Kochi"), "tier1");
});

test("unknown city is tier2", () => {
  assert.equal(cityTier("Rourkela, Odisha"), "tier2");
});

test("blank is other", () => {
  assert.equal(cityTier(""), "other");
  assert.equal(cityTier(null), "other");
  assert.equal(cityTier(undefined), "other");
});

test("case-insensitive", () => {
  assert.equal(cityTier("HYDERABAD"), "metro");
});

test("every tier has a label", () => {
  for (const t of ["remote", "metro", "tier1", "tier2", "other"]) assert.ok(TIER_LABEL[t]);
});

console.log(`\n${passed} passed`);
