import Link from "next/link";

const steps = [
  {
    title: "Upload a roll",
    body: "Add a sparring video and optional context — belt, gi or no-gi, starting position, and what you want to know.",
  },
  {
    title: "Get a roll review",
    body: "Frame reviews the footage and surfaces the few key moments that changed the round, with the likely technical cause.",
  },
  {
    title: "Train the fix",
    body: "Each moment comes with a suggested correction and a drill, plus one priority focus for your next class.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <span className="text-lg font-semibold tracking-tight">Frame</span>
        <nav className="flex items-center gap-3 text-sm">
          <Link
            href="/login"
            className="rounded-md px-3 py-1.5 text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-md bg-zinc-900 px-3 py-1.5 font-medium text-zinc-50 transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Get started
          </Link>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6">
        <section className="flex flex-col items-start gap-6 pt-20 pb-16 sm:pt-28">
          <h1 className="max-w-2xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            AI roll review for BJJ.
          </h1>
          <p className="max-w-xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
            Upload your rolls. Find your leaks. Frame reviews your sparring
            footage and gives you the key moments that changed the round and one
            clear training focus for next class.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/signup"
              className="rounded-md bg-zinc-900 px-5 py-2.5 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Upload a roll
            </Link>
            <Link
              href="/login"
              className="rounded-md border border-zinc-300 px-5 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-600"
            >
              Log in
            </Link>
          </div>
        </section>

        <section className="grid gap-6 border-t border-zinc-200 py-14 sm:grid-cols-3 dark:border-zinc-800">
          {steps.map((step, i) => (
            <div key={step.title} className="flex flex-col gap-2">
              <span className="text-sm font-mono text-zinc-400">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h2 className="text-base font-semibold tracking-tight">
                {step.title}
              </h2>
              <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                {step.body}
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="mx-auto w-full max-w-5xl px-6 py-8 text-xs text-zinc-500">
        Frame gives suggestions based on video visibility. It is a training tool,
        not a replacement for your coach.
      </footer>
    </div>
  );
}
