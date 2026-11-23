// Instant skeleton shown while the dashboard's data loads, so navigating back
// from a roll feels immediate instead of hanging on the previous screen.
export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] animate-pulse px-6 py-8 sm:px-8">
      <div className="flex items-center justify-between gap-4 pb-5">
        <div className="h-9 w-48 rounded bg-surface-raised" />
        <div className="h-10 w-28 rounded-[var(--round-control)] bg-surface-raised" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="overflow-hidden rounded-[var(--round-surface)] border border-line bg-surface"
          >
            <div className="aspect-video w-full bg-surface-raised" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-3/4 rounded bg-surface-raised" />
              <div className="h-3 w-1/2 rounded bg-surface-raised" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
