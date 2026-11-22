import {
  computeEffectiveTags,
  normalizeCustomLabel,
  type AiTagLite,
  type TagOverrideLite,
} from "@frame/core/taxonomy/overrides";
import { tagLabel, type TagLocale } from "@frame/core/taxonomy/tags";
import type { EffectiveTagLite } from "@frame/core/types";

export type RawAiTag = {
  category: "position" | "technique";
  slug: string;
  evidence_seconds: number | null;
};

export type RawOverride = {
  category: "position" | "technique";
  action: "hide" | "add";
  normalized_key: string;
  slug: string | null;
  label: string;
  is_custom: boolean;
};

// Turn a video's reliable AI tags (roll_tags rows) + the owner's overrides into
// the effective, display-ready tag list. The single surface both read sites use.
// Canonical tags (AI + user-added taxonomy) are labelled in the given locale;
// custom user tags keep the author's verbatim text (never translated). `key`
// stays the canonical slug so filters/search are language-neutral.
export function effectiveTagsFor(
  aiRows: RawAiTag[],
  overrideRows: RawOverride[],
  locale: TagLocale = "en",
): EffectiveTagLite[] {
  const aiTags: AiTagLite[] = aiRows.map((r) => ({
    category: r.category,
    slug: r.slug,
    label: tagLabel(r.slug, locale),
    evidence_seconds: r.evidence_seconds,
  }));
  const overrides: TagOverrideLite[] = overrideRows.map((o) => ({
    category: o.category,
    action: o.action,
    normalized_key: o.normalized_key,
    slug: o.slug,
    label: o.label,
    is_custom: o.is_custom,
  }));
  return computeEffectiveTags(aiTags, overrides).map((e) => ({
    category: e.category,
    key: e.slug ?? normalizeCustomLabel(e.label),
    slug: e.slug,
    // Re-label canonical tags in the active locale; custom tags stay verbatim.
    label: e.slug ? tagLabel(e.slug, locale) : e.label,
    evidence_seconds: e.evidence_seconds,
    source: e.source,
  }));
}
