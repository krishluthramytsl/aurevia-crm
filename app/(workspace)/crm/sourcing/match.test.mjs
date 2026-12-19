import test from "node:test";
import assert from "node:assert/strict";
import { matcher, similarJobs } from "./match.ts";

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

test("similar jobs exclude applications, unrelated titles and seniority-only matches", () => {
  const jobs=["Senior Java Engineer","Senior Sales Manager","JavaScript Engineer","Java Developer","Java Engineer"].map((title,i)=>({id:String(i),title}));
  const results=similarJobs("Senior Java Engineer",jobs,new Set(["0"]));
  assert.deepEqual(results.map(r=>r.job.id),["4","3"]);
  assert.deepEqual(results[0].keywords,["java"]);
});
test("suggestions keep exact generic titles, limit results and handle empty inputs", () => {
  const jobs=Array.from({length:6},(_,i)=>({id:String(i),title:"Engineer"}));
  assert.equal(similarJobs("Engineer",jobs,new Set()).length,3);
  assert.deepEqual(similarJobs("",jobs,new Set()),[]);
});
