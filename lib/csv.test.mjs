import assert from "node:assert";
import { parseCsv, parseCandidates } from "./csv.ts";

let passed = 0;
function test(name, fn) { fn(); passed++; console.log(`ok - ${name}`); }

test("parseCsv splits simple rows", () => {
  const g = parseCsv("a,b\n1,2");
  assert.deepEqual(g, [["a", "b"], ["1", "2"]]);
});

test("parseCsv handles quoted comma", () => {
  const g = parseCsv('name,note\n"Rao, A","hi, there"');
  assert.deepEqual(g, [["name", "note"], ["Rao, A", "hi, there"]]);
});

test("parseCsv handles escaped quotes", () => {
  const g = parseCsv('x\n"she said ""hi"""');
  assert.deepEqual(g, [["x"], ['she said "hi"']]);
});

test("parseCsv drops empty rows + CRLF", () => {
  const g = parseCsv("a\r\n1\r\n\r\n2\r\n");
  assert.deepEqual(g, [["a"], ["1"], ["2"]]);
});

test("parseCandidates maps aliases", () => {
  const { rows, errors } = parseCandidates("Full Name,Phone,Skills\nAsha,98765,Java");
  assert.equal(errors.length, 0);
  assert.deepEqual(rows, [{ name: "Asha", email: null, contact: "98765", domain: "Java", visa_status: null }]);
});

test("parseCandidates requires name column", () => {
  const { rows, errors } = parseCandidates("email\nx@y.com");
  assert.equal(rows.length, 0);
  assert.ok(errors[0].includes("name"));
});

test("parseCandidates skips rows missing name", () => {
  const { rows, errors } = parseCandidates("name,email\nAsha,a@x.com\n,b@x.com");
  assert.equal(rows.length, 1);
  assert.ok(errors.some((e) => e.includes("missing name")));
});

test("parseCandidates needs header + 1 data row", () => {
  const { errors } = parseCandidates("name");
  assert.ok(errors[0].includes("header"));
});

console.log(`\n${passed} passed`);
