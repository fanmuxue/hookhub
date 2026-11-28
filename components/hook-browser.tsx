"use client";

import { useMemo, useState } from "react";
import {
  categoryLabel,
  filterHooks,
  type FilterCategory,
  type Hook,
} from "@/lib/hooks";
import { CategoryChips } from "@/components/category-chips";
import { HookCard } from "@/components/hook-card";

function noResultsMessage(
  query: string,
  category: FilterCategory,
): string {
  const trimmed = query.trim();
  const label = category === "all" ? null : categoryLabel(category);

  if (trimmed !== "" && label !== null) {
    return `No hooks match “${trimmed}” in ${label}.`;
  }
  if (trimmed !== "") {
    return `No hooks match “${trimmed}”.`;
  }
  if (label !== null) {
    return `No hooks in ${label} yet.`;
  }
  return "No hooks match.";
}

export function HookBrowser({ hooks }: { hooks: Hook[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FilterCategory>("all");

  const filtered = useMemo(
    () => filterHooks(hooks, { query, category }),
    [hooks, query, category],
  );

  if (hooks.length === 0) {
    return <p className="text-sm text-foreground/65">No hooks yet.</p>;
  }

  const isFiltered = query.trim() !== "" || category !== "all";
  const countLabel = isFiltered
    ? `${filtered.length} of ${hooks.length} hooks`
    : `${hooks.length} ${hooks.length === 1 ? "hook" : "hooks"}`;

  const clearFilters = () => {
    setQuery("");
    setCategory("all");
  };

  return (
    <section aria-label="Hook catalog" className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <CategoryChips active={category} onChange={setCategory} />

        <div className="relative w-full lg:w-72">
          <label htmlFor="hook-search" className="sr-only">
            Search hooks by name or description
          </label>
          <input
            id="hook-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search hooks…"
            autoComplete="off"
            spellCheck={false}
            className="h-10 w-full appearance-none rounded-full border border-foreground/15 bg-transparent px-4 pr-9 text-sm placeholder:text-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground [&::-webkit-search-cancel-button]:hidden"
          />
          {query !== "" && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-sm text-foreground/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <p aria-live="polite" className="text-sm text-foreground/60">
        {countLabel}
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-foreground/15 px-6 py-12 text-center">
          <p className="text-sm text-foreground/70">
            {noResultsMessage(query, category)}
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 min-h-10 rounded-full border border-foreground/15 px-4 text-sm font-medium transition-colors hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
          {filtered.map((hook) => (
            <li key={hook.id} className="h-full">
              <HookCard hook={hook} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
