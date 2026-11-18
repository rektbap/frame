import Link from "next/link";
import { FrameMark } from "@/components/brand/FrameMark";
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
      className="frame-focus-ring rounded-[var(--round-control)] px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90"
      style={{
        backgroundColor: "var(--frame-accent)",
        color: "var(--frame-on-accent)",
      }}
    >
      {children}
    </Link>
  );
}

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-[1240px] items-center justify-between px-6 py-5 sm:px-8">
        <FrameMark className="h-7 w-auto" />
        <nav className="flex items-center gap-2 text-sm">
          <Link
            href="/login"
            className="frame-focus-ring rounded-[var(--round-control)] px-3 py-1.5 font-medium text-secondary transition-colors hover:text-ink"
          >
            Log in
          </Link>
          <PrimaryLink href="/signup">Get started</PrimaryLink>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[1240px] flex-1 px-6 sm:px-8">
        <section className="grid gap-12 pt-16 pb-20 sm:pt-24 lg:grid-cols-2 lg:items-center">
          <div className="flex flex-col items-start gap-6">
            <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-ink sm:text-5xl">
              See the moments that matter.
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-secondary">
              Upload a roll and Frame surfaces the few key moments that changed
              the round — the likely technical cause, a correction and a drill,
              and one clear training focus for next class.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <PrimaryLink href="/signup">Upload a roll</PrimaryLink>
              <Link
                href="/login"
                className="frame-focus-ring rounded-[var(--round-control)] border border-line-strong px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                Log in
              </Link>
            </div>
          </div>

          <div className="w-full">
            <div className="rounded-[var(--round-large)] border border-line bg-surface p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                Key moment
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2 text-sm">
                  <span className="font-mono text-xs text-muted">01</span>
                  <span className="font-mono font-medium tabular-nums text-ink">
                    00:40
                  </span>
                  <span className="text-secondary">standing → sweep</span>
                </div>
                <ConfidenceBadge level="high" />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink">
                The guard pull landed, but the passer closed the distance before
                frames were set.
              </p>
              <div className="mt-4 border-t border-line pt-3">
                <p className="text-xs font-medium text-muted">Correction</p>
                <p className="mt-0.5 text-sm leading-relaxed text-secondary">
                  Establish the near grip before extending — frame on the
                  shoulder to buy the half-second to recover.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-8 border-t border-line py-14 sm:grid-cols-3">
          {steps.map((step, i) => (
            <div key={step.title} className="flex flex-col gap-2">
              <span
                className="font-mono text-sm font-medium tabular-nums"
                style={{ color: "var(--frame-accent)" }}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <h2 className="text-base font-semibold tracking-tight text-ink">
                {step.title}
              </h2>
              <p className="text-sm leading-relaxed text-secondary">
                {step.body}
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="mx-auto w-full max-w-[1240px] px-6 py-8 text-xs leading-relaxed text-muted sm:px-8">
        Frame gives suggestions based on video visibility. It is a training
        tool, not a replacement for your coach.
      </footer>
    </div>
  );
}
