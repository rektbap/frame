import Link from "next/link";
import { FrameMark } from "@/components/brand/FrameMark";
import { BracketCorners } from "@/components/BracketCorners";
import { ConfidenceBadge } from "@/components/ConfidenceBadge";

const steps = [
  {
    title: "Upload a roll",
    body: "Add a sparring video and optional context — belt, gi or no-gi, starting position, and what you want to know.",
  },
  {
    title: "Get a roll review",
    body: "Frame surfaces the few key moments that changed the round, each with the likely technical cause.",
  },
  {
    title: "Train the fix",
    body: "Every moment comes with a correction and a drill, plus one priority focus for your next class.",
  },
];

function PrimaryLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="rounded-[var(--round-control)] px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90"
      style={{ backgroundColor: "var(--ink)", color: "var(--page)" }}
    >
      {children}
    </Link>
  );
}

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <FrameMark />
        <nav className="flex items-center gap-2 text-sm">
          <Link
            href="/login"
            className="rounded-[var(--round-control)] px-3 py-1.5 font-medium text-secondary transition-colors hover:text-ink"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-[var(--round-control)] px-3 py-1.5 font-medium transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--ink)", color: "var(--page)" }}
          >
            Get started
          </Link>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6">
        <section className="grid gap-12 pt-16 pb-20 sm:pt-24 lg:grid-cols-2 lg:items-center">
          <div className="flex flex-col items-start gap-6">
            <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
              Upload your rolls.
              <br />
              Find your leaks.
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-secondary">
              Frame reviews your sparring footage and gives you the few key
              moments that changed the round — the likely cause, a correction,
              and one clear training focus for next class.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <PrimaryLink href="/signup">Upload a roll</PrimaryLink>
              <Link
                href="/login"
                className="rounded-[var(--round-control)] border border-line-strong px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                Log in
              </Link>
            </div>
          </div>

          <div className="w-full">
            <div className="relative aspect-video overflow-hidden rounded-[var(--round-surface)] border border-line bg-black">
              <BracketCorners />
              <span className="absolute left-4 top-4 font-mono text-xs text-white/70">
                00:40
              </span>
              <span className="absolute inset-0 flex items-center justify-center">
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M10 9l5 3-5 3V9z" fill="rgba(255,255,255,0.45)" />
                </svg>
              </span>
            </div>

            <div className="mt-3 rounded-[var(--round-surface)] border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2 text-sm">
                  <span className="font-mono text-xs text-muted">01</span>
                  <span className="font-mono font-medium">00:40</span>
                  <span className="text-secondary">standing → sweep</span>
                </div>
                <ConfidenceBadge level="high" />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink">
                The guard pull landed, but the passer closed the distance before
                frames were set.
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-8 border-t border-line py-14 sm:grid-cols-3">
          {steps.map((step, i) => (
            <div key={step.title} className="flex flex-col gap-2">
              <span className="font-mono text-sm text-muted">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h2 className="font-display text-base font-semibold tracking-tight">
                {step.title}
              </h2>
              <p className="text-sm leading-relaxed text-secondary">
                {step.body}
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="mx-auto w-full max-w-5xl px-6 py-8 text-xs leading-relaxed text-muted">
        Frame gives suggestions based on video visibility. It is a training tool,
        not a replacement for your coach.
      </footer>
    </div>
  );
}
