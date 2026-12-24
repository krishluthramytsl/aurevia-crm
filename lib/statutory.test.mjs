import assert from "node:assert/strict";
import test from "node:test";
import {
  epf,
  esi,
  professionalTaxMaharashtra,
  gratuity,
  monthlyToCtc,
  EPF_WAGE_CEILING,
  ESI_WAGE_CEILING,
} from "./statutory.ts";

test("EPF at ceiling", () => {
  const r = epf(15000);
  assert.equal(r.employee, 1800); // 12%
  assert.equal(r.employerEps, 1249.5); // 8.33% of 15000
  assert.equal(r.employerTotal, 1800);
  assert.equal(r.employerEpf, 550.5);
  assert.equal(EPF_WAGE_CEILING, 15000);
});

test("EPF above ceiling: EPS still capped", () => {
  const r = epf(30000);
  assert.equal(r.employee, 3600);
  assert.equal(r.employerEps, 1249.5); // capped at 15000 base
  assert.equal(r.employerTotal, 3600);
  assert.equal(r.employerEpf, 2350.5);
});

test("ESI applies under ceiling, rounds up", () => {
  const r = esi(20000);
  assert.equal(r.applicable, true);
  assert.equal(r.employee, 150); // ceil(150)
  assert.equal(r.employer, 650); // ceil(650)
});

test("ESI not applicable above ceiling", () => {
  const r = esi(25000);
  assert.equal(r.applicable, false);
  assert.equal(r.employee, 0);
  assert.equal(r.employer, 0);
  assert.equal(ESI_WAGE_CEILING, 21000);
});

test("Professional tax MH slabs", () => {
  assert.equal(professionalTaxMaharashtra(7000), 0);
  assert.equal(professionalTaxMaharashtra(9000), 175);
  assert.equal(professionalTaxMaharashtra(50000), 200);
  assert.equal(professionalTaxMaharashtra(50000, 2), 300); // February
});

test("gratuity eligibility + formula", () => {
  assert.equal(gratuity(26000, 4), 0); // under 5 years
  assert.equal(gratuity(26000, 5), 75000); // (15/26)*26000*5
  assert.equal(gratuity(26000, 5, 7), 90000); // 7 months rounds to 6 years
});

test("CTC roll-up", () => {
  const r = monthlyToCtc({ grossMonthly: 20000, pfWage: 15000 });
  assert.equal(r.grossAnnual, 240000);
  assert.equal(r.employerEpfAnnual, 21600); // 1800*12
  assert.equal(r.employerEsiAnnual, 7800); // 650*12
  assert.equal(r.ctcAnnual, 269400);
});
