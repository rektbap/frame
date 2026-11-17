"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FrameMark } from "@/components/brand/FrameMark";
import { signOut } from "@/lib/auth/actions";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const NAV: { href: string; label: string; icon: ReactNode }[] = [
  {
    href: "/dashboard",
    label: "Rolls",
    icon: (
      <Icon>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M10 9.5l4.5 2.5L10 14.5z" />
      </Icon>
    ),
  },
  {
    href: "/upload",
    label: "Upload",
    icon: (
      <Icon>
        <path d="M12 14V4" />
        <path d="M8 8l4-4 4 4" />
        <path d="M5 14v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4" />
      </Icon>
    ),
  },
  {
    href: "/settings",
    label: "Settings",
    icon: (
      <Icon>
        <line x1="4" y1="8" x2="20" y2="8" />
        <line x1="4" y1="16" x2="20" y2="16" />
        <circle cx="9" cy="8" r="2.3" />
        <circle cx="15" cy="16" r="2.3" />
      </Icon>
    ),
  },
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
    <>
      <header
        className="sticky top-0 z-20 border-b border-line bg-page"
        style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <Link href="/dashboard" className="text-ink">
            <FrameMark />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => {
              const active = isActive(item.href, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-[var(--round-control)] px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-surface-sunken text-ink"
                      : "text-secondary hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <form action={signOut} className="ml-1">
              <button
                type="submit"
                className="rounded-[var(--round-control)] px-3 py-1.5 text-sm font-medium text-secondary transition-colors hover:text-ink"
              >
                Sign out
              </button>
            </form>
          </nav>
        </div>
      </header>

      <nav
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-page md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="mx-auto flex max-w-md items-stretch justify-around">
          {NAV.map((item) => {
            const active = isActive(item.href, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                  active ? "text-ink" : "text-muted"
                }`}
              >
                <span className={active ? "text-signal" : ""}>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
