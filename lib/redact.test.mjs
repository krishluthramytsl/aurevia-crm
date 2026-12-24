import assert from "node:assert/strict";
import test from "node:test";
import { redactEmail, redactPhone, redactPii, containsPii } from "./redact.ts";

test("email", () => {
  assert.equal(redactEmail("reach me at john.doe@acme.co please"), "reach me at j***@acme.co please");
});

test("phone keeps last 4", () => {
  assert.equal(redactPhone("call +91 98765 43210 now"), "call ******3210 now");
  assert.equal(redactPhone("0 9876543210"), "******3210");
});

test("redactPii all types", () => {
  const t = "PAN ABCDE1234F GST 27AAPFU0939F1ZV Aadhaar 9999 9999 0019 ph 9876543210 e a@b.com";
  const r = redactPii(t);
  assert.ok(r.includes("[PAN]"));
  assert.ok(r.includes("[GSTIN]"));
  assert.ok(r.includes("[AADHAAR]"));
  assert.ok(r.includes("******3210"));
  assert.ok(r.includes("a***@b.com"));
  assert.ok(!/ABCDE1234F/.test(r));
  assert.ok(!/9999 9999 0019/.test(r));
});

test("containsPii", () => {
  assert.equal(containsPii("plain text no pii"), false);
  assert.equal(containsPii("email x@y.com"), true);
  assert.equal(containsPii("phone 9876543210"), true);
  assert.equal(containsPii(null), false);
});

test("no false positive on ordinary numbers", () => {
  assert.equal(redactPhone("order 12345 of 2024"), "order 12345 of 2024");
});
