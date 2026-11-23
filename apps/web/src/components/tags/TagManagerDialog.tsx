"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import {
  canonicalTag,
  tagLabel,
  POSITION_SLUGS,
  TECHNIQUE_SLUGS,
} from "@frame/core/taxonomy/tags";
import { normalizeCustomLabel } from "@frame/core/taxonomy/overrides";
import { saveTagEdits } from "@/lib/videos/tagEdits";
import { TagCategoryIcon } from "@/components/tags/TagIcons";

type Category = "position" | "technique";

export type EditorAiTag = {
  category: Category;
  slug: string;
  label: string;
  evidence_seconds: number | null;
};
export type EditorOverride = {
  category: Category;
  action: "hide" | "add";
  normalized_key: string;
  slug: string | null;
  label: string;
  is_custom: boolean;
};
type AddedTag = {
  category: Category;
  key: string;
  slug: string | null;
  label: string;
  isCustom: boolean;
};

const catKey = (c: Category, k: string) => `${c}:${k}`;

function ManagedChip({
  label,
  source,
  onRemove,
  removeLabel,
}: {
  label: string;
  source: "ai" | "user";
  onRemove: () => void;
  removeLabel: string;
}) {
  const t = useTranslations("tags");
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[var(--round-chip)] border border-line bg-surface-sunken py-1 pl-3 pr-1 text-sm text-secondary">
      {label}
      <span className="text-[10px] uppercase tracking-wide text-muted">
        {source === "ai" ? t("sourceAi") : t("sourceYou")}
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        className="frame-focus-ring inline-flex h-7 w-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-ink"
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M6 6l12 12M18 6L6 18"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </span>
  );
}

export function TagManagerDialog({
  videoId,
  aiTags,
  overrides,
  onClose,
  onSaved,
}: {
  videoId: string;
  aiTags: EditorAiTag[];
  overrides: EditorOverride[];
  onClose: () => void;
  onSaved: (message: string, tone?: "neutral" | "error") => void;
}) {
  const t = useTranslations("tags");
  const locale = useLocale() as "en" | "fr";
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  // Any staged edit flips this; a guarded close (backdrop / ESC / ✕) confirms
  // before discarding. A ref (not state) so the ESC listener reads it live.
  const dirtyRef = useRef(false);

  const [hidden, setHidden] = useState<Set<string>>(
    () =>
      new Set(
        overrides
          .filter((o) => o.action === "hide")
          .map((o) => catKey(o.category, o.normalized_key)),
      ),
  );
  const [added, setAdded] = useState<AddedTag[]>(() =>
    overrides
      .filter((o) => o.action === "add")
      .map((o) => ({
        category: o.category,
        key: o.normalized_key,
        slug: o.slug,
        label: o.label,
        isCustom: o.is_custom,
      })),
  );
  const [addCat, setAddCat] = useState<Category>("position");
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [showRemoved, setShowRemoved] = useState(false);

  // Focus management: focus the dialog on open, trap Tab, ESC closes, restore.
  useEffect(() => {
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        if (dirtyRef.current && !window.confirm(t("discard"))) return;
        onClose();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href],button:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      restoreFocusRef.current?.focus?.();
    };
  }, [onClose, t]);

  const shownAi = aiTags.filter((t) => !hidden.has(catKey(t.category, t.slug)));
  const removedAi = aiTags.filter((t) => hidden.has(catKey(t.category, t.slug)));
  const presentKeys = new Set([
    ...shownAi.map((t) => catKey(t.category, t.slug)),
    ...added.map((a) => catKey(a.category, a.key)),
  ]);

  function removeAi(t: EditorAiTag) {
    dirtyRef.current = true;
    setHidden((prev) => new Set(prev).add(catKey(t.category, t.slug)));
  }
  function restoreAi(t: EditorAiTag) {
    dirtyRef.current = true;
    setHidden((prev) => {
      const next = new Set(prev);
      next.delete(catKey(t.category, t.slug));
      return next;
    });
  }
  function removeAdded(a: AddedTag) {
    dirtyRef.current = true;
    setAdded((prev) =>
      prev.filter((x) => !(x.category === a.category && x.key === a.key)),
    );
  }
  function addTaxonomy(slug: string) {
    const k = catKey(addCat, slug);
    dirtyRef.current = true;
    // Re-adding a hidden AI tag just restores it (keeps its evidence).
    if (hidden.has(k)) {
      setHidden((prev) => {
        const next = new Set(prev);
        next.delete(k);
        return next;
      });
      setQuery("");
      return;
    }
    if (presentKeys.has(k)) return;
    setAdded((prev) => [
      ...prev,
      {
        category: addCat,
        key: slug,
        slug,
        label: tagLabel(slug, locale),
        isCustom: false,
      },
    ]);
    setQuery("");
  }
  function addCustom(label: string) {
    const clean = label.trim();
    if (clean.length < 2) return;
    const key = normalizeCustomLabel(clean);
    if (presentKeys.has(catKey(addCat, key))) return;
    dirtyRef.current = true;
    setAdded((prev) => [
      ...prev,
      { category: addCat, key, slug: null, label: clean, isCustom: true },
    ]);
    setQuery("");
  }

  // Guarded close for accidental dismissals (backdrop / ✕). The explicit Cancel
  // button discards directly — that's its job — so it doesn't route through here.
  function requestClose() {
    if (dirtyRef.current && !window.confirm(t("discard"))) return;
    onClose();
  }

  async function onSave() {
    setSaving(true);
    const res = await saveTagEdits({
      videoId,
      hides: removedAi.map((t) => ({ category: t.category, slug: t.slug })),
      adds: added.map((a) => ({
        category: a.category,
        slug: a.isCustom ? null : a.slug,
        label: a.label,
        isCustom: a.isCustom,
      })),
    });
    setSaving(false);
    if (res.error) {
      onSaved(t("editorError"), "error");
      return;
    }
    onClose();
    onSaved(t("updated"));
    router.refresh();
  }

  const slugs = addCat === "position" ? POSITION_SLUGS : TECHNIQUE_SLUGS;
  const q = query.trim().toLowerCase();
  // An alias typed into the search (e.g. "knee slice") resolves to its canonical
  // tag ("Knee cut pass") so the user can still find and add it by label match.
  const aliasMatch = query.trim() ? canonicalTag(query.trim()) : null;
  const options = (slugs as readonly string[])
    .filter(
      (s) =>
        !presentKeys.has(catKey(addCat, s)) &&
        !hidden.has(catKey(addCat, s)),
    )
    .map((s) => ({ slug: s, label: tagLabel(s, locale) }))
    .filter(
      (o) =>
        !q ||
        o.label.toLowerCase().includes(q) ||
        (aliasMatch?.category === addCat && aliasMatch.slug === o.slug),
    )
    .slice(0, 8);
  const canOfferCustom =
    q.length >= 2 &&
    !aliasMatch &&
    !presentKeys.has(catKey(addCat, normalizeCustomLabel(query)));

  const groups: { labelKey: "positions" | "techniques"; category: Category }[] =
    [
      { labelKey: "positions", category: "position" },
      { labelKey: "techniques", category: "technique" },
    ];
  const addCatLabel = t(
    addCat === "position" ? "categoryPositions" : "categoryTechniques",
  );

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-[rgba(3,7,14,0.74)] p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tag-editor-title"
        tabIndex={-1}
        className="flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-[18px] border border-line-strong bg-surface outline-none sm:max-h-[85vh] sm:w-[min(650px,100%)] sm:rounded-[18px]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <h2
              id="tag-editor-title"
              className="text-lg font-semibold tracking-tight text-ink"
            >
              {t("editorTitle")}
            </h2>
            <p className="mt-1 text-sm text-secondary">
              {t("editorSubtitle")}
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label={t("editorClose")}
            className="frame-focus-ring inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-line text-muted hover:text-ink"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto px-6 py-5">
          {groups.map((g) => {
            const chips = [
              ...shownAi
                .filter((t) => t.category === g.category)
                .map((t) => ({
                  key: catKey(t.category, t.slug),
                  label: t.label,
                  source: "ai" as const,
                  onRemove: () => removeAi(t),
                })),
              ...added
                .filter((a) => a.category === g.category)
                .map((a) => ({
                  key: catKey(a.category, a.key),
                  label: a.label,
                  source: "user" as const,
                  onRemove: () => removeAdded(a),
                })),
            ];
            return (
              <div key={g.category} className="mb-5">
                <p className="mb-2.5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted">
                  <TagCategoryIcon
                    category={g.category}
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  {t(g.labelKey)}
                </p>
                {chips.length === 0 ? (
                  <p className="text-sm text-muted">{t("none")}</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {chips.map((c) => (
                      <ManagedChip
                        key={c.key}
                        label={c.label}
                        source={c.source}
                        onRemove={c.onRemove}
                        removeLabel={`Remove ${c.label}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Add a tag */}
          <div className="mt-6 border-t border-line pt-5">
            <p className="text-sm font-semibold text-ink">{t("addMissing")}</p>
            <div className="mt-3 inline-flex rounded-[10px] border border-line p-1">
              {groups.map((g) => (
                <button
                  key={g.category}
                  type="button"
                  onClick={() => setAddCat(g.category)}
                  className="frame-focus-ring rounded-[7px] px-3 py-1.5 text-sm transition-colors"
                  style={
                    addCat === g.category
                      ? {
                          backgroundColor:
                            "color-mix(in srgb, var(--frame-accent) 16%, var(--surface))",
                          color: "var(--ink)",
                        }
                      : { color: "var(--secondary)" }
                  }
                >
                  {t(g.labelKey)}
                </button>
              ))}
            </div>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={40}
              placeholder={t("editorSearch", { category: addCatLabel })}
              aria-label={t("editorSearchAria", { category: addCatLabel })}
              className="frame-focus-ring mt-3 h-11 w-full rounded-[10px] border border-line bg-surface-sunken px-3.5 text-sm text-ink outline-none placeholder:text-muted"
            />
            <ul className="mt-2 flex flex-col gap-1.5">
              {options.map((o) => (
                <li key={o.slug}>
                  <button
                    type="button"
                    onClick={() => addTaxonomy(o.slug)}
                    className="frame-focus-ring flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[9px] border border-line bg-surface-sunken px-3.5 text-left text-sm text-ink hover:border-line-strong"
                  >
                    {o.label}
                    <span style={{ color: "var(--frame-accent)" }}>
                      {t("add")}
                    </span>
                  </button>
                </li>
              ))}
              {canOfferCustom && (
                <li>
                  <button
                    type="button"
                    onClick={() => addCustom(query)}
                    className="frame-focus-ring flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[9px] border border-dashed border-line-strong bg-surface-sunken px-3.5 text-left text-sm text-ink"
                  >
                    {t("createCustom", { query: query.trim() })}
                    <span style={{ color: "var(--frame-accent)" }}>
                      {t("add")}
                    </span>
                  </button>
                </li>
              )}
              {options.length === 0 && !canOfferCustom && (
                <li className="px-1 py-2 text-xs text-muted">
                  {q ? t("noMatchCreate") : t("allKnown")}
                </li>
              )}
            </ul>
          </div>

          {/* Removed AI tags */}
          {removedAi.length > 0 && (
            <div className="mt-6 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => setShowRemoved((v) => !v)}
                className="frame-focus-ring text-sm text-muted hover:text-ink"
                aria-expanded={showRemoved}
              >
                {showRemoved ? "▾" : "▸"}{" "}
                {t("removedAi", { count: removedAi.length })}
              </button>
              {showRemoved && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {removedAi.map((tag) => (
                    <span
                      key={catKey(tag.category, tag.slug)}
                      className="inline-flex items-center gap-2 rounded-[var(--round-chip)] border border-line bg-transparent py-1 pl-3 pr-1 text-sm text-muted"
                    >
                      {tag.label}
                      <button
                        type="button"
                        onClick={() => restoreAi(tag)}
                        className="frame-focus-ring rounded-full px-2 py-0.5 text-xs font-medium"
                        style={{ color: "var(--frame-link)" }}
                        aria-label={t("restoreTag", { label: tag.label })}
                      >
                        {t("restore")}
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-line px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onClose}
            className="frame-focus-ring min-h-[44px] rounded-[var(--round-control)] border border-line px-4 text-sm font-medium text-secondary hover:text-ink"
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="frame-focus-ring min-h-[44px] rounded-[var(--round-control)] px-4 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{
              backgroundColor: "var(--frame-accent)",
              color: "var(--frame-on-accent)",
            }}
          >
            {saving ? t("saving") : t("saveChanges")}
          </button>
        </div>
      </div>
    </div>
  );
}

