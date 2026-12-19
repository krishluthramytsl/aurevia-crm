import assert from "node:assert/strict";
import test from "node:test";
import { calendar } from "./format.ts";
const record = {id:"abc",title:"A, B; C\r\nATTENDEE:bad",scheduled_at:"2026-12-25T13:00:00+05:30",mode:"phone",location:null};
test("UTC and escaped calendar fields",()=>{
  const text=calendar(record);
  assert.ok(text.includes("DTSTART:20261225T073000Z\r\n"));
  assert.ok(text.includes("SUMMARY:A\\, B\\; C\\nATTENDEE:bad\r\n"));
  assert.ok(!text.includes("LOCATION:"));
  assert.ok(text.endsWith("END:VCALENDAR\r\n"));
});
test("UTF-8 folding round trip",()=>{
  const location="東京".repeat(60);
  const text=calendar({...record,location});
  assert.ok(text.split("\r\n").every(l=>Buffer.byteLength(l)<=75));
  assert.ok(text.replaceAll("\r\n ","").includes("LOCATION:"+location));
});
