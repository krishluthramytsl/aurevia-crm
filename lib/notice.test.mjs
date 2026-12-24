import assert from "node:assert/strict";
import test from "node:test";
import { parseNotice, noticeBucket, canJoinBy, NOTICE_LABEL } from "./notice.ts";

test("immediate", () => {
  assert.deepEqual(parseNotice("Immediate joiner"), { days: 0, immediate: true });
  assert.equal(noticeBucket("available now"), "immediate");
});

test("days / weeks / months", () => {
  assert.equal(parseNotice("15 days").days, 15);
  assert.equal(parseNotice("2 weeks").days, 14);
  assert.equal(parseNotice("3 months").days, 90);
});

test("range takes worst case", () => {
  assert.equal(parseNotice("30-60 days").days, 60);
});

test("buckets", () => {
  assert.equal(noticeBucket("15 days"), "within_15");
  assert.equal(noticeBucket("1 month"), "within_30");
  assert.equal(noticeBucket("45 days"), "within_60");
  assert.equal(noticeBucket("90 days"), "over_60");
  assert.equal(noticeBucket("whenever"), "unknown");
});

test("labels cover every bucket", () => {
  for (const b of ["immediate", "within_15", "within_30", "within_60", "over_60", "unknown"]) {
    assert.ok(NOTICE_LABEL[b]);
  }
});

test("canJoinBy", () => {
  const soon = new Date();
  soon.setUTCDate(soon.getUTCDate() + 10);
  const far = new Date();
  far.setUTCDate(far.getUTCDate() + 100);
  assert.equal(canJoinBy("30 days", far.toISOString()), true);
  assert.equal(canJoinBy("30 days", soon.toISOString()), false);
  assert.equal(canJoinBy("unknown", far.toISOString()), false);
});
