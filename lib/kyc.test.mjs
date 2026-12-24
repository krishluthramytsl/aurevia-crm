import assert from "node:assert/strict";
import test from "node:test";
import {
  isValidPan,
  isValidGstin,
  panFromGstin,
  isValidAadhaar,
  maskAadhaar,
  isValidCin,
} from "./kyc.ts";

test("PAN format", () => {
  assert.equal(isValidPan("ABCDE1234F"), true);
  assert.equal(isValidPan("abcde1234f"), true); // case-insensitive
  assert.equal(isValidPan("ABCDE12345"), false); // last must be a letter
  assert.equal(isValidPan("ABC1234F"), false); // too short
  assert.equal(isValidPan(""), false);
  assert.equal(isValidPan(null), false);
});

test("GSTIN format + checksum", () => {
  assert.equal(isValidGstin("27AAPFU0939F1ZV"), true); // Maharashtra sample
  assert.equal(isValidGstin("27AAPFU0939F1ZX"), false); // bad checksum
  assert.equal(isValidGstin("99AAPFU0939F1ZV"), false); // invalid state code
  assert.equal(isValidGstin("27AAPFU0939F1Z"), false); // too short
  assert.equal(isValidGstin(null), false);
});

test("PAN extracted from GSTIN", () => {
  assert.equal(panFromGstin("27AAPFU0939F1ZV"), "AAPFU0939F");
  assert.equal(panFromGstin("27AAPFU0939F1ZX"), null); // invalid gstin
});

test("Aadhaar Verhoeff checksum", () => {
  assert.equal(isValidAadhaar("999999990019"), true); // UIDAI test value
  assert.equal(isValidAadhaar("999999990011"), false); // bad check digit
  assert.equal(isValidAadhaar("012345678901"), false); // cannot start 0
  assert.equal(isValidAadhaar("12345678901"), false); // 11 digits
  assert.equal(isValidAadhaar("9999 9999 0019"), true); // spaces tolerated
});

test("Aadhaar masking", () => {
  assert.equal(maskAadhaar("999999990019"), "XXXX XXXX 0019");
  assert.equal(maskAadhaar("bad"), "");
});

test("CIN format", () => {
  assert.equal(isValidCin("L17110MH1973PLC019786"), true);
  assert.equal(isValidCin("Z17110MH1973PLC019786"), false); // must start L/U
  assert.equal(isValidCin("L17110MH1850PLC019786"), true); // year floor ok
  assert.equal(isValidCin("L17110MH2999PLC019786"), false); // future year
});
