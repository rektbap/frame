// Run with: npm test  (node --test, type-stripped — no test-runner dependency).
import { test } from "node:test";
import assert from "node:assert/strict";
import { athleteIdentitySchema } from "../src/schema/athleteIdentity.ts";
import { enforceAttribution } from "../src/athlete/attribution.ts";
import { reportSchema, type Report } from "../src/schema/report.ts";

// --- identity input validation -------------------------------------------------

test("frame_anchor requires the full anchor triple", () => {
  assert.ok(
    athleteIdentitySchema.safeParse({
      mode: "frame_anchor",
      anchorSeconds: 12.4,
      anchorXNorm: 0.64,
      anchorYNorm: 0.51,
    }).success,
  );
  assert.ok(
    !athleteIdentitySchema.safeParse({
      mode: "frame_anchor",
      anchorSeconds: 12.4,
      anchorXNorm: 0.64,
      // missing anchorYNorm
    }).success,
  );
});

test("anchor coordinates must be within [0,1] and seconds finite and >= 0", () => {
  const base = { mode: "frame_anchor", anchorSeconds: 1, anchorXNorm: 0.5, anchorYNorm: 0.5 };
  assert.ok(!athleteIdentitySchema.safeParse({ ...base, anchorXNorm: 1.5 }).success);
  assert.ok(!athleteIdentitySchema.safeParse({ ...base, anchorYNorm: -0.1 }).success);
  assert.ok(!athleteIdentitySchema.safeParse({ ...base, anchorSeconds: -1 }).success);
  assert.ok(!athleteIdentitySchema.safeParse({ ...base, anchorSeconds: Infinity }).success);
  assert.ok(!athleteIdentitySchema.safeParse({ ...base, anchorSeconds: Number.NaN }).success);
});

test("description mode requires a usable (>=5 char) description", () => {
  assert.ok(
    athleteIdentitySchema.safeParse({ mode: "description", description: "blue gi" }).success,
  );
  assert.ok(!athleteIdentitySchema.safeParse({ mode: "description", description: "abc" }).success);
  assert.ok(!athleteIdentitySchema.safeParse({ mode: "description", description: "   " }).success);
  assert.ok(!athleteIdentitySchema.safeParse({ mode: "description" }).success);
});

test("general mode needs neither anchor nor description; anchor description is capped at 200", () => {
  assert.ok(athleteIdentitySchema.safeParse({ mode: "general" }).success);
  assert.ok(
    athleteIdentitySchema.safeParse({
      mode: "frame_anchor",
      anchorSeconds: 1,
      anchorXNorm: 0.5,
      anchorYNorm: 0.5,
      description: "white gi, starting on the right",
    }).success,
  );
  assert.ok(
    !athleteIdentitySchema.safeParse({
      mode: "frame_anchor",
      anchorSeconds: 1,
      anchorXNorm: 0.5,
      anchorYNorm: 0.5,
      description: "x".repeat(201),
    }).success,
  );
});

// --- deterministic attribution guardrail ---------------------------------------

function reportWith(partial: Partial<Report>): Report {
  return {
    summary: "s",
    overall_pattern: "p",
    priority_focus: "f",
    next_training_focus: "n",
    insights: [],
    ...partial,
  } as Report;
}

const userInsight = {
  timestamp: "0:10",
  position: "guard",
  event: "pass",
  what_happened: "w",
  likely_cause: "c",
  correction: "co",
  drill: "d",
  confidence: "high" as const,
};

test("general mode strips all personal attribution", () => {
  const out = enforceAttribution(
    reportWith({
      subject_attribution: { mode: "frame_anchor", status: "supported" },
      insights: [{ ...userInsight, perspective: "user", attribution_status: "supported" }],
    }),
    "general",
  );
  assert.equal(out.subject_attribution?.status, "unavailable");
  assert.equal(out.subject_attribution?.mode, "general");
  assert.equal(out.insights[0].perspective, "neutral");
  assert.equal(out.insights[0].attribution_status, "unavailable");
});

test("a user insight can never be stronger than the report-level status", () => {
  const out = enforceAttribution(
    reportWith({
      subject_attribution: { mode: "frame_anchor", status: "uncertain" },
      insights: [{ ...userInsight, perspective: "user", attribution_status: "supported" }],
    }),
    "frame_anchor",
  );
  assert.equal(out.insights[0].attribution_status, "uncertain"); // capped down
});

test("supported personal claims pass through; neutral observations are not capped", () => {
  const out = enforceAttribution(
    reportWith({
      subject_attribution: { mode: "frame_anchor", status: "supported" },
      insights: [
        { ...userInsight, perspective: "user", attribution_status: "supported" },
        { ...userInsight, perspective: "neutral", attribution_status: "supported" },
      ],
    }),
    "frame_anchor",
  );
  assert.equal(out.insights[0].attribution_status, "supported");
  assert.equal(out.insights[1].attribution_status, "supported");
});

test("missing attribution defaults to uncertain in a personalized mode", () => {
  const out = enforceAttribution(
    reportWith({ insights: [{ ...userInsight }] }),
    "description",
  );
  assert.equal(out.subject_attribution?.status, "uncertain");
  assert.equal(out.subject_attribution?.mode, "description");
  assert.equal(out.insights[0].perspective, "neutral");
});

// --- report schema backward compatibility --------------------------------------

test("reportSchema accepts a pre-feature report with no attribution fields", () => {
  const legacy = {
    summary: "s",
    overall_pattern: "p",
    priority_focus: "f",
    next_training_focus: "n",
    insights: [userInsight],
  };
  assert.ok(reportSchema.safeParse(legacy).success);
});

test("reportSchema accepts attribution fields when present", () => {
  const withAttr = {
    summary: "s",
    overall_pattern: "p",
    priority_focus: "f",
    next_training_focus: "n",
    subject_attribution: {
      mode: "frame_anchor",
      status: "supported",
      observed_cues: "white gi at 0:12",
      limitations: [],
    },
    insights: [{ ...userInsight, perspective: "user", attribution_status: "supported" }],
  };
  assert.ok(reportSchema.safeParse(withAttr).success);
});
