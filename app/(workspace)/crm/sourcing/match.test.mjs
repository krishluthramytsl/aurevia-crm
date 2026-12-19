import test from "node:test";
import assert from "node:assert/strict";
import { matcher } from "./match.ts";

test("distinct title terms count once even when repeated in description", () => {
  const score = matcher("Java Engineer", "Java SQL SQL AWS");
  assert.deepEqual(score("JAVA, java / SQL"), {titleHits:["java"],detailHits:["sql"],points:4});
  assert.ok(score("Java").points > score("SQL AWS").points);
});
test("matches whole technology names", () => {
  const score = matcher("C# .NET JavaScript", "C++ Node.js");
  assert.equal(score("C Java NET Node").points,0);
  assert.equal(score("C# .net c++ node.js").points,8);
});
test("empty and generic domains do not produce matches", () => {
  const score = matcher("Hiring for a role with 3 years experience",null);
  for(const input of [null,"","for a role","3 years"]) assert.equal(score(input).points,0);
});
