// node --test (type-stripped). Lives outside src/.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeEffectiveTags,
  hiddenAiKeys,
  normalizeCustomLabel,
  type AiTagLite,
  type TagOverrideLite,
} from "../src/taxonomy/overrides.ts";
import { validateTitle, validateManualTitle } from "../src/schema/titles.ts";

const LABELS: Record<string, string> = {
  "half-guard": "Half guard",
  mount: "Mount",
  "knee-cut-pass": "Knee cut pass",
  "back-take": "Back take",
};
const ai = (slug: string, evidence_seconds: number | null = null): AiTagLite => ({
  category: slug === "knee-cut-pass" ? "technique" : "position",
  slug,
  label: LABELS[slug] ?? slug,
  evidence_seconds,
});

const hide = (category: string, key: string): TagOverrideLite => ({
  category: category as TagOverrideLite["category"],
  action: "hide",
  normalized_key: key,
  slug: key,
  label: key,
  is_custom: false,
});
const add = (
  category: string,
  key: string,
  label: string,
  slug: string | null = key,
  is_custom = false,
): TagOverrideLite => ({
  category: category as TagOverrideLite["category"],
  action: "add",
  normalized_key: key,
  slug,
  label,
  is_custom,
});

test("effective: AI tags only — source ai, evidence preserved", () => {
  const out = computeEffectiveTags([ai("half-guard", 84), ai("mount")], []);
  assert.equal(out.length, 2);
  const hg = out.find((t) => t.slug === "half-guard");
  assert.equal(hg?.source, "ai");
  assert.equal(hg?.evidence_seconds, 84);
  assert.equal(hg?.label, "Half guard");
});

test("effective: hide removes an AI tag everywhere", () => {
  const out = computeEffectiveTags(
    [ai("half-guard", 84), ai("mount")],
    [hide("position", "mount")],
  );
  assert.deepEqual(
    out.map((t) => t.slug).sort(),
    ["half-guard"],
  );
});

test("effective: restore = no hide override → AI tag returns with evidence", () => {
  // "restore" is modeled as the hide simply not being present.
  const out = computeEffectiveTags([ai("mount", 42)], []);
  assert.equal(out[0].source, "ai");
  assert.equal(out[0].evidence_seconds, 42);
});

test("effective: add canonical → user tag, no evidence", () => {
  const out = computeEffectiveTags(
    [ai("half-guard", 84)],
    [add("technique", "knee-cut-pass", "Knee cut pass")],
  );
  const kcp = out.find((t) => t.slug === "knee-cut-pass");
  assert.equal(kcp?.source, "user");
  assert.equal(kcp?.evidence_seconds, null);
});

test("effective: add custom → user tag, slug null", () => {
  const out = computeEffectiveTags(
    [],
    [add("technique", "reverse de la riva", "Reverse De La Riva", null, true)],
  );
  assert.equal(out.length, 1);
  assert.equal(out[0].source, "user");
  assert.equal(out[0].slug, null);
  assert.equal(out[0].label, "Reverse De La Riva");
  assert.equal(out[0].evidence_seconds, null);
});

test("effective: a user add beats a hide of the same tag (re-add)", () => {
  const out = computeEffectiveTags(
    [ai("mount", 42)],
    [hide("position", "mount"), add("position", "mount", "Mount")],
  );
  assert.equal(out.length, 1);
  assert.equal(out[0].slug, "mount");
  assert.equal(out[0].source, "user");
});

test("hiddenAiKeys: lists hides, excludes re-added", () => {
  const keys = hiddenAiKeys([
    hide("position", "mount"),
    hide("technique", "back-take"),
    add("technique", "back-take", "Back take"),
  ]);
  assert.deepEqual([...keys].sort(), ["position:mount"]);
});

test("normalizeCustomLabel lowercases/trims/collapses", () => {
  assert.equal(normalizeCustomLabel("  Reverse   De La Riva "), "reverse de la riva");
});

test("validateTitle accepts a grounded title, keeps unicode", () => {
  assert.equal(
    validateTitle({ suggested_title: "Half guard retention vs knee-cut pressure" }),
    "Half guard retention vs knee-cut pressure",
  );
  assert.equal(validateTitle({ suggested_title: "Passagem de guarda à força" }), "Passagem de guarda à força");
});

test("validateTitle rejects empty / over-72 / unsupported / generic", () => {
  assert.equal(validateTitle({ suggested_title: "   " }), null);
  assert.equal(validateTitle({ suggested_title: "x".repeat(73) }), null);
  assert.equal(
    validateTitle({ suggested_title: "A fine title", title_supported: false }),
    null,
  );
  assert.equal(validateTitle({ suggested_title: "BJJ sparring session" }), null);
  assert.equal(validateTitle({ nope: true }), null);
});

test("validateManualTitle trims and bounds length", () => {
  assert.equal(validateManualTitle("  My roll  "), "My roll");
  assert.equal(validateManualTitle(""), null);
  assert.equal(validateManualTitle("x".repeat(73)), null);
});
