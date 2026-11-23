// node --test (type-stripped). Lives outside src/.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  resolveLocale,
  localeFromAcceptLanguage,
  isPreference,
  isLocale,
} from "../src/i18n/locale.ts";
import { tagLabel, canonicalTag } from "../src/taxonomy/tags.ts";

test("locale precedence: explicit preference wins over the browser", () => {
  assert.equal(resolveLocale("fr", "en-US,en;q=0.9"), "fr");
  assert.equal(resolveLocale("en", "fr-FR,fr;q=0.9"), "en");
});

test("locale precedence: auto / missing resolves from Accept-Language", () => {
  assert.equal(resolveLocale("auto", "fr-FR,fr;q=0.9"), "fr");
  assert.equal(resolveLocale("auto", "en-US"), "en");
  assert.equal(resolveLocale(null, undefined), "en"); // fallback
});

test("Accept-Language: French variants resolve to fr, else English", () => {
  for (const h of ["fr-FR", "fr-CH,fr;q=0.9", "fr-CA", "fr"]) {
    assert.equal(localeFromAcceptLanguage(h), "fr", h);
  }
  assert.equal(localeFromAcceptLanguage("de-DE,de;q=0.9"), "en");
  // Highest q-weight wins, not document order.
  assert.equal(localeFromAcceptLanguage("en-US;q=0.6,fr;q=0.9"), "fr");
  assert.equal(localeFromAcceptLanguage("fr;q=0.3,en;q=0.9"), "en");
});

test("preference / locale guards", () => {
  assert.ok(isPreference("auto") && isPreference("en") && isPreference("fr"));
  assert.ok(!isPreference("de") && !isPreference(undefined));
  assert.ok(isLocale("en") && isLocale("fr") && !isLocale("auto"));
});

test("tag labels: English default, French on request", () => {
  assert.equal(tagLabel("half-guard"), "Half guard");
  assert.equal(tagLabel("half-guard", "fr"), "Demi-garde");
  assert.equal(tagLabel("mount", "fr"), "Montée");
  assert.equal(tagLabel("guard-pass", "fr"), "Passage de garde");
  // Unknown slug returns itself unchanged.
  assert.equal(tagLabel("made-up", "fr"), "made-up");
});

test("search aliases: French terms resolve to the canonical slug", () => {
  assert.equal(canonicalTag("demi-garde")?.slug, "half-guard");
  assert.equal(canonicalTag("passage de garde")?.slug, "guard-pass");
  assert.equal(canonicalTag("renversement")?.slug, "sweep");
  // Accent-insensitive: "Montée" and "montee" both resolve.
  assert.equal(canonicalTag("Montée")?.slug, "mount");
  assert.equal(canonicalTag("montee")?.slug, "mount");
  // canonicalTag's label stays the English canonical (stable for storage).
  assert.equal(canonicalTag("demi-garde")?.label, "Half guard");
});

test("English aliases still resolve", () => {
  assert.equal(canonicalTag("knee slice")?.slug, "knee-cut-pass");
  assert.equal(canonicalTag("rnc")?.slug, "rear-naked-choke");
  assert.equal(canonicalTag("half guard")?.slug, "half-guard");
});
