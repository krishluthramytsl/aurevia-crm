import assert from "node:assert/strict";
import test from "node:test";
import { isValidPincode, postalZone, postalCircle } from "./pincode.ts";

test("valid / invalid PIN", () => {
  assert.equal(isValidPincode("560001"), true);
  assert.equal(isValidPincode("400 001"), true); // space tolerated
  assert.equal(isValidPincode("012345"), false); // cannot start 0
  assert.equal(isValidPincode("5600011"), false); // 7 digits
  assert.equal(isValidPincode("abc123"), false);
  assert.equal(isValidPincode(null), false);
});

test("postal zone by first digit", () => {
  assert.equal(postalZone("110001"), "Northern (Delhi/Haryana/Punjab/HP/J&K)");
  assert.equal(postalZone("400001"), "Western");
  assert.equal(postalZone("560001"), "Southern");
  assert.equal(postalZone("700001"), "Eastern");
  assert.equal(postalZone("900001"), "Army Postal");
  assert.equal(postalZone("000000"), "unknown");
});

test("postal circle by prefix", () => {
  assert.equal(postalCircle("110001"), "Delhi");
  assert.equal(postalCircle("400001"), "Maharashtra");
  assert.equal(postalCircle("560001"), "Karnataka");
  assert.equal(postalCircle("600001"), "Tamil Nadu");
  assert.equal(postalCircle("700001"), "West Bengal");
  assert.equal(postalCircle("990000"), null); // unmapped prefix
});
