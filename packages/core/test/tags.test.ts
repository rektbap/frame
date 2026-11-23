// Run with: npm test  (node --test, type-stripped — no test-runner dependency).
// Lives outside src/ so tsc (include: ["src"]) doesn't need allowImportingTsExtensions.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canonicalTag,
  normalizeDetectedTags,
  tagLabel,
  isKnownSlug,
  isDisplayConfidence,
  POSITION_SLUGS,
  TECHNIQUE_SLUGS,
  TAG_TAXONOMY_VERSION,
  type RawDetectedTag,
} from "../src/taxonomy/tags.ts";
import { detectedTagSchema, tagExtractionSchema } from "../src/schema/tags.ts";

test("taxonomy version is pinned", () => {
  assert.equal(TAG_TAXONOMY_VERSION, "bjj-tags-v1");
});

test("canonicalTag resolves known slugs and normalizes casing/separators", () => {
  assert.deepEqual(canonicalTag("half-guard"), {
    slug: "half-guard",
    category: "position",
    label: "Half guard",
  });
  assert.equal(canonicalTag("Half Guard")?.slug, "half-guard");
  assert.equal(canonicalTag("half_guard")?.slug, "half-guard");
  assert.equal(canonicalTag("  KNEE   CUT  PASS ")?.slug, "knee-cut-pass");
});

test("canonicalTag resolves conservative aliases", () => {
  assert.equal(canonicalTag("knee slice")?.slug, "knee-cut-pass");
  assert.equal(canonicalTag("RNC")?.slug, "rear-naked-choke");
  assert.equal(canonicalTag("back mount")?.slug, "back-control");
  assert.equal(canonicalTag("ankle lock")?.slug, "straight-ankle-lock");
});

test("canonicalTag drops unknown / empty / nullish input", () => {
  assert.equal(canonicalTag("flying-armbar-from-the-rafters"), null);
  assert.equal(canonicalTag(""), null);
  assert.equal(canonicalTag("   "), null);
  assert.equal(canonicalTag(null), null);
  assert.equal(canonicalTag(undefined), null);
});

test("tagLabel and isKnownSlug", () => {
  assert.equal(tagLabel("rear-naked-choke"), "Rear naked choke");
  assert.equal(tagLabel("north-south"), "North-south");
  assert.equal(tagLabel("not-a-slug"), "not-a-slug");
  assert.equal(isKnownSlug("mount"), true);
  assert.equal(isKnownSlug("not-a-slug"), false);
});

test("slug lists cover the full taxonomy", () => {
  assert.equal(POSITION_SLUGS.length, 14);
  assert.equal(TECHNIQUE_SLUGS.length, 18);
});

test("normalize: category comes from the taxonomy, not the model", () => {
  const out = normalizeDetectedTags([
    { slug: "half-guard", category: "technique", confidence: "high" },
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0].category, "position");
});

test("normalize: drops unsupported slugs, keeps supported ones", () => {
  const out = normalizeDetectedTags([
    { slug: "mount", confidence: "high" },
    { slug: "spinning-space-lock", confidence: "high" },
  ]);
  assert.deepEqual(
    out.map((t) => t.slug),
    ["mount"],
  );
});

test("normalize: dedupes per (category,slug) keeping higher confidence", () => {
  const out = normalizeDetectedTags([
    { slug: "mount", confidence: "low" },
    { slug: "mount", confidence: "high" },
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0].confidence, "high");
});

test("normalize: same confidence prefers the occurrence with a timecode", () => {
  const out = normalizeDetectedTags([
    { slug: "mount", confidence: "high" },
    { slug: "mount", confidence: "high", evidence_seconds: 42 },
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0].evidence_seconds, 42);
});

test("normalize: sanitizes evidence_seconds (floor; drop negative/out-of-range)", () => {
  const floored = normalizeDetectedTags([
    { slug: "mount", confidence: "high", evidence_seconds: 42.9 },
  ]);
  assert.equal(floored[0].evidence_seconds, 42);

  const negative = normalizeDetectedTags([
    { slug: "mount", confidence: "high", evidence_seconds: -5 },
  ]);
  assert.equal(negative[0].evidence_seconds, null);

  const outOfRange = normalizeDetectedTags(
    [{ slug: "mount", confidence: "high", evidence_seconds: 9999 }],
    { durationSeconds: 300 },
  );
  assert.equal(outOfRange[0].evidence_seconds, null);

  const inRange = normalizeDetectedTags(
    [{ slug: "mount", confidence: "high", evidence_seconds: 120 }],
    { durationSeconds: 300 },
  );
  assert.equal(inRange[0].evidence_seconds, 120);
});

test("normalize: empty input yields empty output", () => {
  assert.deepEqual(normalizeDetectedTags([]), []);
});

test("normalize: ignores a garbage confidence value", () => {
  const out = normalizeDetectedTags([
    { slug: "mount", confidence: "very-sure" as unknown as RawDetectedTag["confidence"] },
  ]);
  assert.deepEqual(out, []);
});

test("isDisplayConfidence filters out low", () => {
  assert.equal(isDisplayConfidence("high"), true);
  assert.equal(isDisplayConfidence("medium"), true);
  assert.equal(isDisplayConfidence("low"), false);
});

test("detectedTagSchema accepts a good tag and rejects bad ones", () => {
  assert.equal(
    detectedTagSchema.safeParse({
      slug: "half-guard",
      confidence: "high",
      evidence_seconds: 84,
    }).success,
    true,
  );
  assert.equal(
    detectedTagSchema.safeParse({ slug: "half-guard", confidence: "nope" })
      .success,
    false,
  );
  assert.equal(
    detectedTagSchema.safeParse({ confidence: "high" }).success,
    false, // missing slug
  );
});

test("tagExtractionSchema defaults detected_tags to []", () => {
  const r = tagExtractionSchema.safeParse({ taxonomy_version: "bjj-tags-v1" });
  assert.equal(r.success, true);
  if (r.success) assert.deepEqual(r.data.detected_tags, []);
});
