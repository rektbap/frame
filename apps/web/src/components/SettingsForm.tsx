"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { BELT_LEVELS } from "@frame/core/constants";
import { updateProfile } from "@/lib/profile/actions";

const BELT_ACCENT: Record<string, string> = {
  "": "#7ca7fa",
  white: "var(--belt-white)",
  blue: "var(--belt-blue)",
  purple: "var(--belt-purple)",
  brown: "var(--belt-brown)",
  black: "var(--belt-black)",
};

const OPTIONS = ["", ...BELT_LEVELS] as const;

type Status = "idle" | "saved" | "error";

export function SettingsForm({ initialBelt }: { initialBelt: string | null }) {
  const t = useTranslations("settings");
  const tBelts = useTranslations("belts");
  const [belt, setBelt] = useState(initialBelt ?? "");
  const [status, setStatus] = useState<Status>("idle");
  const [pending, startTransition] = useTransition();

  // One click: select, update the shell accent live, then persist. On failure
  // we revert both the selection and the live accent.
  function choose(value: string) {
    if (value === belt && status !== "error") return;
    const previous = belt;
    setBelt(value);
    setStatus("idle");

    const shell = document.querySelector("[data-belt]");
    shell?.setAttribute("data-belt", value);

    startTransition(async () => {
      const fd = new FormData();
      fd.set("belt_level", value);
      const res = await updateProfile({ error: null, saved: false }, fd);
      if (res.error) {
        setBelt(previous);
        shell?.setAttribute("data-belt", previous);
        setStatus("error");
      } else {
        setStatus("saved");
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        role="radiogroup"
        aria-label={t("beltGroupLabel")}
        className="flex flex-wrap gap-2"
      >
        {OPTIONS.map((opt) => {
          const selected = belt === opt;
          const swatch = BELT_ACCENT[opt] ?? "#7ca7fa";
          const label = opt ? tBelts(opt) : tBelts("unset");
          return (
            <button
              key={opt || "unset"}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={pending}
              onClick={() => choose(opt)}
              className="frame-focus-ring cursor-pointer rounded-[var(--round-control)] border px-4 py-2.5 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
              style={{
                borderColor: selected
                  ? "var(--frame-accent)"
                  : "var(--line-strong)",
                backgroundColor: selected
                  ? "var(--surface-raised)"
                  : "transparent",
                boxShadow: selected ? "0 0 0 1px var(--frame-accent)" : undefined,
              }}
            >
              <span className="flex flex-col items-center gap-2">
                {/* Belt mini-bar with a rank tab */}
                <span
                  className="relative h-2 w-12 overflow-hidden rounded-full border border-line-strong"
                  style={{
                    backgroundColor: opt ? swatch : "transparent",
                  }}
                  aria-hidden="true"
                >
                  {opt && (
                    <span
                      className="absolute right-1.5 top-0 h-full w-2"
                      style={{
                        backgroundColor:
                          opt === "black"
                            ? "var(--frame-logo-red)"
                            : "rgba(0,0,0,0.35)",
                      }}
                    />
                  )}
                </span>
                <span
                  className="text-xs font-medium"
                  style={{
                    color: selected ? "var(--ink)" : "var(--secondary)",
                  }}
                >
                  {label}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <p className="h-4 text-xs" aria-live="polite">
        {pending && <span className="text-muted">{t("beltSaving")}</span>}
        {!pending && status === "saved" && (
          <span style={{ color: "var(--success)" }}>{t("beltSaved")}</span>
        )}
        {!pending && status === "error" && (
          <span style={{ color: "var(--danger)" }}>{t("beltError")}</span>
        )}
      </p>
    </div>
  );
}
