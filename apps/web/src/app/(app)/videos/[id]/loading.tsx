// Instant skeleton shown while the roll page's data loads, so clicking a roll
// from the dashboard feels immediate instead of hanging on the previous screen.
export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] animate-pulse px-6 py-8 sm:px-8">
      <div className="h-4 w-28 rounded bg-surface-raised" />

      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="h-8 w-2/3 rounded bg-surface-raised" />
          <div className="mt-3 flex gap-2">
            <div className="h-6 w-20 rounded-[var(--round-chip)] bg-surface-raised" />
            <div className="h-6 w-16 rounded-[var(--round-chip)] bg-surface-raised" />
            <div className="h-6 w-24 rounded-[var(--round-chip)] bg-surface-raised" />
          </div>
        </div>
        <div className="h-9 w-20 rounded-[var(--round-control)] bg-surface-raised" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="aspect-video w-full rounded-[var(--round-surface)] bg-surface-raised" />
        </div>
        <div className="flex flex-col gap-6 lg:col-span-5">
          <div className="space-y-2">
            <div className="h-3 w-24 rounded bg-surface-raised" />
            <div className="h-4 w-full rounded bg-surface-raised" />
            <div className="h-4 w-4/5 rounded bg-surface-raised" />
          </div>
          <div className="space-y-2">
            <div className="h-3 w-28 rounded bg-surface-raised" />
            <div className="h-4 w-full rounded bg-surface-raised" />
          </div>
          <div className="h-28 w-full rounded-[var(--round-large)] bg-surface-raised" />
        </div>
      </div>

      <div className="mt-10 space-y-4">
        <div className="h-5 w-40 rounded bg-surface-raised" />
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-40 w-full rounded-[var(--round-surface)] border border-line bg-surface-raised"
          />
        ))}
      </div>
    </div>
  );
}
