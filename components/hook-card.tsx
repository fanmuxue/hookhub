import { categoryLabel, type Hook } from "@/lib/hooks";
import { categoryStyles } from "@/lib/category-styles";

export function HookCard({ hook }: { hook: Hook }) {
  return (
    <article className="flex h-full flex-col gap-3 rounded-xl border border-foreground/10 bg-foreground/[0.03] p-5 transition-colors hover:border-foreground/25">
      <span
        className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${categoryStyles[hook.category]}`}
      >
        {categoryLabel(hook.category)}
      </span>

      <h2 className="text-[1.05rem] font-semibold leading-snug tracking-tight">
        {hook.name}
      </h2>

      <p className="line-clamp-4 flex-1 text-sm leading-relaxed text-foreground/65">
        {hook.description}
      </p>

      <a
        href={hook.repoUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
      >
        View repo
        <span aria-hidden="true">↗</span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </article>
  );
}
