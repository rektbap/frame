"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { deleteVideo } from "@/lib/videos/deleteActions";

// Solid destructive red for the confirm button only (the trigger stays a ghost
// danger action). Darker than the app's --danger (#ee6b73) so white label text
// meets AA contrast; the spec reserves a stronger red for this one control.
const DANGER_SOLID = "#BE3948";
const DANGER_SOLID_HOVER = "#D64B5A";

function TrashIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m2 0v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7m4 4v5m4-5v5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Roll-detail destructive action: a subtle ghost-danger "Delete roll" trigger
// and its confirmation dialog. Deletion itself is the server action deleteVideo
// (owner-checked, storage + cascade). On success we leave for the dashboard with
// a ?deleted=1 flag that surfaces the "Roll deleted." toast.
export function DeleteRoll({
  videoId,
  title,
}: {
  videoId: string;
  title: string;
}) {
  const t = useTranslations("deleteRoll");
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        className="frame-focus-ring inline-flex min-h-[40px] shrink-0 items-center gap-2 self-start rounded-[11px] border px-3.5 text-sm font-medium transition-colors"
        style={{
          borderColor: "color-mix(in srgb, var(--danger) 42%, transparent)",
          color: "var(--danger)",
          backgroundColor: hover
            ? "color-mix(in srgb, var(--danger) 12%, transparent)"
            : "transparent",
        }}
      >
        <TrashIcon />
        {t("trigger")}
      </button>
      {open && (
        <DeleteRollDialog
          videoId={videoId}
          title={title}
          onClose={() => setOpen(false)}
          restoreFocusTo={triggerRef}
        />
      )}
    </>
  );
}

function DeleteRollDialog({
  videoId,
  title,
  onClose,
  restoreFocusTo,
}: {
  videoId: string;
  title: string;
  onClose: () => void;
  restoreFocusTo: RefObject<HTMLButtonElement | null>;
}) {
  const t = useTranslations("deleteRoll");
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Live mirror of `deleting` for the keydown listener (it closes over state).
  const deletingRef = useRef(false);
  useEffect(() => {
    deletingRef.current = deleting;
  }, [deleting]);

  // Focus the Cancel button on open, trap Tab, ESC closes (unless deleting),
  // lock body scroll, and restore focus to the trigger on close.
  useEffect(() => {
    cancelRef.current?.focus();
    const trigger = restoreFocusTo.current;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (deletingRef.current) return;
        e.preventDefault();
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
      trigger?.focus?.();
    };
  }, [onClose, restoreFocusTo]);

  async function confirmDelete() {
    setDeleting(true);
    setError(null);
    const res = await deleteVideo({ videoId });
    if (res.error) {
      setDeleting(false);
      setError(t("error"));
      return;
    }
    // Keep buttons disabled through the navigation (don't clear `deleting`): the
    // roll is gone, so the dashboard shows the success toast via ?deleted=1.
    router.replace("/dashboard?deleted=1");
  }

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-[rgba(3,7,14,0.74)] p-4 backdrop-blur-sm sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !deleting) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-roll-title"
        aria-describedby="delete-roll-desc"
        className="w-full max-w-[476px] rounded-[18px] border border-line-strong bg-surface-raised p-6 outline-none sm:p-7"
      >
        <div
          aria-hidden="true"
          className="mb-4 inline-flex h-[42px] w-[42px] items-center justify-center rounded-[11px]"
          style={{
            backgroundColor: "color-mix(in srgb, var(--danger) 15%, transparent)",
            color: "var(--danger)",
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path
              d="M10.3 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.7 3.86a2 2 0 0 0-3.4 0Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M12 9.5v4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx="12" cy="17" r="1" fill="currentColor" />
          </svg>
        </div>

        <h2
          id="delete-roll-title"
          className="text-[22px] font-bold tracking-tight text-ink sm:text-2xl"
        >
          {t("title")}
        </h2>
        <p
          id="delete-roll-desc"
          className="mt-3 text-sm leading-relaxed text-secondary"
        >
          {t.rich("body", {
            title,
            b: (chunks) => (
              <span className="font-semibold text-ink">{chunks}</span>
            ),
          })}
        </p>

        {error && (
          <p
            role="alert"
            className="mt-4 text-sm"
            style={{ color: "var(--danger)" }}
          >
            {error}
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="frame-focus-ring inline-flex min-h-[44px] items-center justify-center rounded-[var(--round-control)] border border-line-strong px-5 text-sm font-medium text-secondary transition-colors hover:text-ink disabled:opacity-50"
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            disabled={deleting}
            aria-busy={deleting}
            className="frame-focus-ring inline-flex min-h-[44px] items-center justify-center rounded-[var(--round-control)] px-5 text-sm font-semibold text-white transition-colors disabled:opacity-80"
            style={{ backgroundColor: deleting ? DANGER_SOLID_HOVER : DANGER_SOLID }}
            onMouseEnter={(e) => {
              if (!deleting)
                e.currentTarget.style.backgroundColor = DANGER_SOLID_HOVER;
            }}
            onMouseLeave={(e) => {
              if (!deleting)
                e.currentTarget.style.backgroundColor = DANGER_SOLID;
            }}
          >
            {deleting ? t("deleting") : t("confirm")}
          </button>
        </div>
      </div>
    </div>
  );
}
