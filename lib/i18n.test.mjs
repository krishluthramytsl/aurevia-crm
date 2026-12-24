import assert from "node:assert/strict";
import test from "node:test";
import { t, translator, resolveLocale, isLocale, LOCALES, DEFAULT_LOCALE, LOCALE_LABEL } from "./i18n.ts";

test("resolve + isLocale", () => {
  assert.equal(resolveLocale("hi"), "hi");
  assert.equal(resolveLocale("fr"), DEFAULT_LOCALE);
  assert.equal(resolveLocale(null), DEFAULT_LOCALE);
  assert.equal(isLocale("en"), true);
  assert.equal(isLocale("xx"), false);
});

test("translate en + hi", () => {
  assert.equal(t("en", "nav.jobs"), "Jobs");
  assert.equal(t("hi", "nav.jobs"), "नौकरियाँ");
});

test("unknown locale falls back to English", () => {
  assert.equal(t("fr", "jobs.search"), "Search");
});

test("translator binds locale", () => {
  const tr = translator("hi");
  assert.equal(tr("common.save"), "सहेजें");
});

test("every key exists in every locale", () => {
  const keys = Object.keys({
    "nav.jobs": 1, "nav.companies": 1, "nav.login": 1, "nav.signup": 1,
    "jobs.title": 1, "jobs.search": 1, "jobs.clear": 1, "jobs.apply": 1,
    "jobs.applied": 1, "jobs.none": 1, "charter.title": 1,
    "common.save": 1, "common.cancel": 1, "common.loading": 1,
  });
  for (const loc of LOCALES) {
    for (const k of keys) {
      assert.equal(typeof t(loc, k), "string");
      assert.ok(t(loc, k).length > 0, `${loc}:${k} empty`);
    }
    assert.ok(LOCALE_LABEL[loc]);
  }
});
