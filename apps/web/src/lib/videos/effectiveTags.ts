import {
  computeEffectiveTags,
  normalizeCustomLabel,
  type AiTagLite,
  type TagOverrideLite,
} from "@frame/core/taxonomy/overrides";
import { tagLabel } from "@frame/core/taxonomy/tags";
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
export function effectiveTagsFor(
  aiRows: RawAiTag[],
  overrideRows: RawOverride[],
): EffectiveTagLite[] {
  const aiTags: AiTagLite[] = aiRows.map((r) => ({
    category: r.category,
    slug: r.slug,
    label: tagLabel(r.slug),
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
    label: e.label,
    evidence_seconds: e.evidence_seconds,
    source: e.source,
  }));
}
