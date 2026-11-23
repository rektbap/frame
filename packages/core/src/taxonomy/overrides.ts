// MatReplay — effective tags: the user-visible tag set after the owner's edits.
//
// AI observations live in `roll_tags` (machine layer). User corrections live in
// a separate `user_tag_overrides` layer (hide an AI tag / add a taxonomy or
// custom tag), so a tag re-extraction or full reanalysis never undoes an edit.
//
//   effective = (AI tags minus hidden) union (user-added)
//
// deduped by (category, normalized_key), where a user `add` beats a `hide`
// (re-adding). Restoring a hidden AI tag is done by REMOVING its hide override
// (not by adding), so the AI tag comes back with its original evidence timecode.
//
// Self-contained except for tagLabel/types from ./tags, so it is unit-testable.

// Type-only import (erased at runtime) so this module stays free of runtime
// deps and is unit-testable under `node --test`.
import type { TagCategory } from "./tags";

// Minimal AI tag shape needed here (a subset of a roll_tags row). `label` is the
// canonical display label (the caller derives it via tagLabel(slug)).
export type AiTagLite = {
  category: TagCategory;
  slug: string;
  label: string;
  evidence_seconds: number | null;
};

export type TagOverrideLite = {
  category: TagCategory;
  action: "hide" | "add";
  normalized_key: string;
  slug: string | null; // canonical slug, or null for a custom tag
  label: string;
  is_custom: boolean;
};

export type EffectiveTag = {
  category: TagCategory;
  slug: string | null; // null for a custom user tag
  label: string;
  evidence_seconds: number | null; // only AI tags carry a timecode
  source: "ai" | "user";
};

// Normalize a custom label for dedup/compare (not for display).
export function normalizeCustomLabel(raw: string): string {
  return raw.toLowerCase().trim().replace(/\s+/g, " ");
}

export function computeEffectiveTags(
  aiTags: AiTagLite[],
  overrides: TagOverrideLite[],
): EffectiveTag[] {
  const byKey = new Map<string, EffectiveTag>();
  const keyOf = (category: string, k: string) => `${category}:${k}`;

  // 1. Seed with AI tags (key = canonical slug).
  for (const t of aiTags) {
    byKey.set(keyOf(t.category, t.slug), {
      category: t.category,
      slug: t.slug,
      label: t.label,
      evidence_seconds: t.evidence_seconds,
      source: "ai",
    });
  }
  // 2. Hide: drop the AI tag from the effective set.
  for (const o of overrides) {
    if (o.action === "hide") byKey.delete(keyOf(o.category, o.normalized_key));
  }
  // 3. Add: user tag (null evidence); overrides a hide, and adds custom tags.
  for (const o of overrides) {
    if (o.action !== "add") continue;
    byKey.set(keyOf(o.category, o.normalized_key), {
      category: o.category,
      slug: o.slug,
      label: o.label,
      evidence_seconds: null,
      source: "user",
    });
  }
  return [...byKey.values()];
}

// Keys of AI tags the user has hidden (for the editor's "Removed AI tags" list).
// key = `${category}:${normalized_key}`. A re-add un-hides it.
export function hiddenAiKeys(overrides: TagOverrideLite[]): Set<string> {
  const s = new Set<string>();
  const added = new Set<string>();
  for (const o of overrides) {
    if (o.action === "add") added.add(`${o.category}:${o.normalized_key}`);
  }
  for (const o of overrides) {
    if (o.action !== "hide") continue;
    const k = `${o.category}:${o.normalized_key}`;
    if (!added.has(k)) s.add(k);
  }
  return s;
}
