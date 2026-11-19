"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FrameMark } from "@/components/brand/FrameMark";
import { signOut } from "@/lib/auth/actions";

const NAV = [
  { href: "/dashboard", label: "Rolls" },
  { href: "/upload", label: "Upload" },
  { href: "/settings", label: "Settings" },
];

function isActive(href: string, pathname: string): boolean {
  if (href === "/dashboard") {
    return pathname === "/dashboard" || pathname.startsWith("/videos");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppNav() {
  const pathname = usePathname();

  return (
    <header
      className="sticky top-0 z-20 border-b border-line bg-header"
      style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-4 sm:h-[72px] sm:px-8">
        <Link
          href="/dashboard"
          aria-label="MatReplay — your rolls"
          className="frame-focus-ring rounded-[var(--round-control)]"
        >
          {/* Knot-only on mobile so the wordmark never crowds the nav tabs. */}
          <FrameMark variant="mark" className="h-8 w-auto sm:hidden" />
          <FrameMark className="hidden h-9 w-auto sm:block" />
        </Link>

        <nav className="flex items-center gap-0.5 sm:gap-1">
          {NAV.map((item) => {
            const active = isActive(item.href, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="frame-focus-ring relative rounded-[var(--round-control)] px-2.5 py-2 text-sm font-medium transition-colors sm:px-3"
                style={{ color: active ? "var(--ink)" : "var(--secondary)" }}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2.5 -bottom-px h-0.5 rounded-full sm:inset-x-3"
                    style={{ backgroundColor: "var(--frame-accent)" }}
                  />
                )}
              </Link>
            );
          })}
          <form action={signOut} className="ml-0.5 hidden sm:block">
            <button
              type="submit"
              className="frame-focus-ring rounded-[var(--round-control)] px-3 py-2 text-sm font-medium transition-colors"
              style={{ color: "var(--secondary)" }}
            >
              Sign out
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
