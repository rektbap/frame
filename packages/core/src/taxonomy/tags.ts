// MatReplay — versioned BJJ tag taxonomy for the searchable roll library.
//
// Separate from the report taxonomies in constants.ts (positions/events/failure
// causes used for the 3 coaching insights). These slugs drive the library's
// position/technique tags. Canonical display labels live here in code — a
// model-provided label never overrides them, and unknown slugs are dropped
// rather than invented. Bump TAG_TAXONOMY_VERSION when the vocabulary changes.
//
// This module is intentionally self-contained (no relative imports) so it can be
// unit-tested directly and reused on both server and client.

export const TAG_TAXONOMY_VERSION = "bjj-tags-v1";

export type TagCategory = "position" | "technique";
export type TagConfidence = "high" | "medium" | "low";

type TagDef = { category: TagCategory; label: string };

// slug -> { category, canonical label }. Positions first, then techniques.
const TAG_DEFS = {
  // Positions
  standing: { category: "position", label: "Standing" },
  "closed-guard": { category: "position", label: "Closed guard" },
  "open-guard": { category: "position", label: "Open guard" },
  "half-guard": { category: "position", label: "Half guard" },
  "butterfly-guard": { category: "position", label: "Butterfly guard" },
  "seated-guard": { category: "position", label: "Seated guard" },
  "side-control": { category: "position", label: "Side control" },
  "north-south": { category: "position", label: "North-south" },
  mount: { category: "position", label: "Mount" },
  "back-control": { category: "position", label: "Back control" },
  turtle: { category: "position", label: "Turtle" },
  "front-headlock": { category: "position", label: "Front headlock" },
  "knee-on-belly": { category: "position", label: "Knee on belly" },
  "leg-entanglement": { category: "position", label: "Leg entanglement" },
  // Techniques
  "guard-pass": { category: "technique", label: "Guard pass" },
  "knee-cut-pass": { category: "technique", label: "Knee cut pass" },
  "toreando-pass": { category: "technique", label: "Toreando pass" },
  "body-lock-pass": { category: "technique", label: "Body lock pass" },
  "guard-recovery": { category: "technique", label: "Guard recovery" },
  sweep: { category: "technique", label: "Sweep" },
  "back-take": { category: "technique", label: "Back take" },
  "single-leg-takedown": { category: "technique", label: "Single-leg takedown" },
  "double-leg-takedown": { category: "technique", label: "Double-leg takedown" },
  "mount-escape": { category: "technique", label: "Mount escape" },
  "side-control-escape": {
    category: "technique",
    label: "Side control escape",
  },
  armbar: { category: "technique", label: "Armbar" },
  "triangle-choke": { category: "technique", label: "Triangle choke" },
  kimura: { category: "technique", label: "Kimura" },
  guillotine: { category: "technique", label: "Guillotine" },
  "rear-naked-choke": { category: "technique", label: "Rear naked choke" },
  "straight-ankle-lock": {
    category: "technique",
    label: "Straight ankle lock",
  },
  "heel-hook": { category: "technique", label: "Heel hook" },
} as const satisfies Record<string, TagDef>;

export type TagSlug = keyof typeof TAG_DEFS;

// Unambiguous synonyms -> canonical slug (keys are already normalized). Keep this
// conservative: only map terms whose intent is unmistakable.
const ALIASES: Record<string, TagSlug> = {
  "knee-slice": "knee-cut-pass",
  "knee-slice-pass": "knee-cut-pass",
  rnc: "rear-naked-choke",
  "mata-leao": "rear-naked-choke",
  "back-mount": "back-control",
  "rear-mount": "back-control",
  "ankle-lock": "straight-ankle-lock",
  "straight-ankle": "straight-ankle-lock",
};

const ALL_SLUGS = Object.keys(TAG_DEFS) as TagSlug[];
export const POSITION_SLUGS: TagSlug[] = ALL_SLUGS.filter(
  (s) => TAG_DEFS[s].category === "position",
);
export const TECHNIQUE_SLUGS: TagSlug[] = ALL_SLUGS.filter(
  (s) => TAG_DEFS[s].category === "technique",
);

// Confidences shown in the user-facing library; `low` is stored for QA only.
export const DISPLAY_CONFIDENCES: readonly TagConfidence[] = ["high", "medium"];
export function isDisplayConfidence(c: string): boolean {
  return c === "high" || c === "medium";
}

// Normalize free text to a candidate slug: lowercase, trim, unify separators.
function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export type CanonicalTag = {
  slug: TagSlug;
  category: TagCategory;
  label: string;
};

// Resolve a raw model slug/label to a canonical tag, or null if unsupported.
export function canonicalTag(
  raw: string | null | undefined,
): CanonicalTag | null {
  if (!raw) return null;
  const s = toSlug(raw);
  if (!s) return null;
  const resolved = (ALIASES[s] ?? s) as TagSlug;
  const def = TAG_DEFS[resolved];
  if (!def) return null;
  return { slug: resolved, category: def.category, label: def.label };
}

export function tagLabel(slug: string): string {
  return TAG_DEFS[slug as TagSlug]?.label ?? slug;
}

export function isKnownSlug(slug: string): boolean {
  return slug in TAG_DEFS;
}

// --- normalization of a model's detected_tags into a clean, deduped set ---

export type RawDetectedTag = {
  category?: string | null;
  slug: string;
  confidence: TagConfidence;
  evidence_seconds?: number | null;
  evidence_note?: string | null;
};

export type NormalizedTag = {
  category: TagCategory;
  slug: TagSlug;
  label: string;
  confidence: TagConfidence;
  evidence_seconds: number | null;
  evidence_note: string | null;
};

const CONFIDENCE_RANK: Record<TagConfidence, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

// Canonicalize, drop unsupported, dedupe per (category, slug) keeping the most
// reliable occurrence, and sanitize evidence timecodes. The category is taken
// from the taxonomy (authoritative), never the model. Optionally clamp a
// timecode to the video duration. Never fabricates a tag or a timestamp.
export function normalizeDetectedTags(
  raw: RawDetectedTag[],
  opts: { durationSeconds?: number } = {},
): NormalizedTag[] {
  const byKey = new Map<string, NormalizedTag>();

  for (const t of raw) {
    const canon = canonicalTag(t.slug);
    if (!canon) continue;
    if (
      t.confidence !== "high" &&
      t.confidence !== "medium" &&
      t.confidence !== "low"
    ) {
      continue;
    }

    let seconds: number | null = null;
    const ev = t.evidence_seconds;
    if (typeof ev === "number" && Number.isFinite(ev) && ev >= 0) {
      const floored = Math.floor(ev);
      const max = opts.durationSeconds;
      const outOfRange =
        typeof max === "number" && max > 0 && floored > Math.ceil(max) + 1;
      if (!outOfRange) seconds = floored;
    }

    const note =
      typeof t.evidence_note === "string" && t.evidence_note.trim()
        ? t.evidence_note.trim().slice(0, 400)
        : null;

    const candidate: NormalizedTag = {
      category: canon.category,
      slug: canon.slug,
      label: canon.label,
      confidence: t.confidence,
      evidence_seconds: seconds,
      evidence_note: note,
    };

    const key = `${canon.category}:${canon.slug}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, candidate);
      continue;
    }
    const higherConfidence =
      CONFIDENCE_RANK[candidate.confidence] >
      CONFIDENCE_RANK[existing.confidence];
    const sameConfidenceGainsTime =
      CONFIDENCE_RANK[candidate.confidence] ===
        CONFIDENCE_RANK[existing.confidence] &&
      existing.evidence_seconds == null &&
      candidate.evidence_seconds != null;
    if (higherConfidence || sameConfidenceGainsTime) {
      byKey.set(key, candidate);
    }
  }

  return [...byKey.values()];
}
