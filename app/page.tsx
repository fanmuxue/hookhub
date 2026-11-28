import { HookBrowser } from "@/components/hook-browser";
import { hooks } from "@/lib/hooks";

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-14">
      <header className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="font-mono text-3xl font-semibold tracking-tight">
            hookhub
          </h1>
          <p className="text-foreground/65">
            Open-source hooks for Claude Code.
          </p>
        </div>

        <a
          href="https://code.claude.com/docs/en/hooks"
          target="_blank"
          rel="noopener noreferrer"
          className="w-fit rounded-sm text-sm font-medium text-foreground/70 underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        >
          What&apos;s a hook? <span aria-hidden="true">↗</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </header>

      <main className="flex flex-col">
        <HookBrowser hooks={hooks} />
      </main>
    </div>
  );
}
