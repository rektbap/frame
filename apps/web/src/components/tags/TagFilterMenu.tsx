"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { TagFilterOption } from "@frame/core/types";
import { TagCategoryIcon } from "@/components/tags/TagIcons";

// A compact multi-select populated only from the user's own observed tags.
// Selected count shows on the trigger; the popover closes on Escape / outside
// click. Belt accent marks the active state only (never tag identity).
export function TagFilterMenu({
  category,
  label,
  options,
  selected,
  onToggle,
}: {
  category: "position" | "technique";
  label: string;
  options: TagFilterOption[];
  selected: Set<string>;
  onToggle: (slug: string) => void;
}) {
  const t = useTranslations("library");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const lower = label.toLowerCase();

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const count = selected.size;
  const q = query.trim().toLowerCase();
  const filtered = q
    ? options.filter((o) => o.label.toLowerCase().includes(q))
    : options;

  const disabled = options.length === 0;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={btnRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="frame-focus-ring inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[var(--round-control)] border px-3 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:gap-2 sm:px-3.5"
        style={
          count
            ? {
                borderColor: "var(--frame-accent)",
                backgroundColor:
                  "color-mix(in srgb, var(--frame-accent) 12%, var(--surface))",
                color: "var(--ink)",
              }
            : { borderColor: "var(--line-strong)", color: "var(--secondary)" }
        }
      >
        <TagCategoryIcon
          category={category}
          className="hidden h-4 w-4 shrink-0 text-muted sm:inline-flex"
          aria-hidden="true"
        />
        {label}
        {count > 0 && (
          <span
            className="rounded-[var(--round-chip)] px-1.5 text-[11px] font-bold leading-5"
            style={{
              backgroundColor: "var(--frame-accent)",
              color: "var(--frame-on-accent)",
            }}
          >
            {count}
          </span>
        )}
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path
            d="M6 9l6 6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <div
          className="absolute left-0 z-20 mt-2 w-[min(280px,calc(100vw-32px))] overflow-hidden rounded-[var(--round-surface)] border border-line bg-surface shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
          role="listbox"
          aria-label={label}
        >
          {options.length > 6 && (
            <div className="border-b border-line p-2">
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("searchInMenu", { label: lower })}
                aria-label={t("searchInMenuAria", { label: lower })}
                className="frame-focus-ring h-9 w-full rounded-[var(--round-control)] border border-line bg-surface-sunken px-3 text-sm text-ink outline-none placeholder:text-muted"
              />
            </div>
          )}
          <ul className="max-h-[256px] overflow-auto p-1.5">
            {filtered.length === 0 && (
              <li className="px-2.5 py-2 text-xs text-muted">
                {t("noMatchingIn", { label: lower })}
              </li>
            )}
            {filtered.map((o) => {
              const on = selected.has(o.key);
              return (
                <li key={o.key}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => onToggle(o.key)}
                    className="frame-focus-ring flex min-h-[40px] w-full items-center justify-between gap-2 rounded-[var(--round-control)] px-2 py-1.5 text-left text-sm text-secondary transition-colors hover:bg-surface-hover hover:text-ink"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border"
                        style={
                          on
                            ? {
                                backgroundColor: "var(--frame-accent)",
                                borderColor: "var(--frame-accent)",
                              }
                            : { borderColor: "var(--line-strong)" }
                        }
                      >
                        {on && (
                          <svg
                            width="11"
                            height="11"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <path
                              d="M5 12l5 5L20 6"
                              stroke="var(--frame-on-accent)"
                              strokeWidth="3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </span>
                      <span className={on ? "text-ink" : undefined}>
                        {o.label}
                      </span>
                    </span>
                    <span className="text-xs text-muted">{o.count}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
