"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { updateTitle } from "@/lib/videos/titleActions";
import { TITLE_MAX } from "@frame/core/schema/titles";
import {
  TitleProvenance,
  type TitleSource,
} from "@/components/title/TitleProvenance";

// The roll title on the detail header: read mode shows the title + a pencil and
// a small provenance line; edit mode is an inline field with Save/Cancel, a
// length counter near the limit, and Enter/Escape. Saving stamps source='user'
// so AI auto-naming never overrides it afterward.
export function EditableRollTitle({
  videoId,
  title,
  source,
}: {
  videoId: string;
  title: string;
  source: TitleSource;
}) {
  const router = useRouter();
  const t = useTranslations("title");
  const inputRef = useRef<HTMLInputElement>(null);

  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(title);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The displayed title/provenance come straight from server props, so an AI
  // auto-title or an applied suggestion (which refresh the page) always show
  // through. We only hold the in-progress edit value locally.
  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  function startEdit() {
    setValue(title);
    setError(null);
    setEditing(true);
  }
  function cancel() {
    setEditing(false);
    setError(null);
  }
  async function save() {
    const next = value.trim();
    if (!next) {
      setError(t("addError"));
      return;
    }
    if (next === title) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setError(null);
    const res = await updateTitle({ videoId, title: next });
    setSaving(false);
    if (res.error || !res.title) {
      setError(t("saveError"));
      return;
    }
    setEditing(false);
    router.refresh();
  }

  if (!editing) {
    return (
      <div>
        <div className="flex items-start gap-2.5">
          <h1 className="min-w-0 break-words text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">
            {title}
          </h1>
          <button
            type="button"
            onClick={startEdit}
            aria-label={t("editTitle")}
            className="frame-focus-ring mt-1.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-line text-muted transition-colors hover:border-line-strong hover:text-ink"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 20h4L18.5 9.5a2 2 0 0 0-2.83-2.83L5 17.5V20z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
        <TitleProvenance source={source} />
      </div>
    );
  }

  const remaining = TITLE_MAX - value.length;
  return (
    <div>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-stretch">
        <input
          ref={inputRef}
          value={value}
          maxLength={TITLE_MAX}
          disabled={saving}
          aria-label={t("rollTitle")}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void save();
            } else if (e.key === "Escape") {
              e.preventDefault();
              cancel();
            }
          }}
          className="frame-focus-ring min-h-[52px] w-full min-w-0 rounded-[var(--round-input)] border border-line bg-surface px-4 text-[22px] font-bold tracking-tight text-ink outline-none sm:flex-1"
        />
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="frame-focus-ring min-h-[44px] rounded-[var(--round-control)] px-4 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{
              backgroundColor: "var(--frame-accent)",
              color: "var(--frame-on-accent)",
            }}
          >
            {saving ? t("saving") : t("save")}
          </button>
          <button
            type="button"
            onClick={cancel}
            disabled={saving}
            className="frame-focus-ring min-h-[44px] rounded-[var(--round-control)] border border-line px-4 text-sm font-medium text-secondary hover:text-ink disabled:opacity-50"
          >
            {t("cancel")}
          </button>
        </div>
      </div>
      <p className="mt-1.5 text-xs text-muted">
        {t("counterHint", { max: TITLE_MAX })}
        {remaining <= 12 ? t("counterLeft", { n: remaining }) : ""}
      </p>
      {error && (
        <p className="mt-1.5 text-xs" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      )}
    </div>
  );
}
