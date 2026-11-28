import { CATEGORIES, type FilterCategory } from "@/lib/hooks";

const OPTIONS = [{ slug: "all", label: "All" }, ...CATEGORIES] as const;

type CategoryChipsProps = {
  active: FilterCategory;
  onChange: (category: FilterCategory) => void;
};

export function CategoryChips({ active, onChange }: CategoryChipsProps) {
  return (
    <div
      role="group"
      aria-label="Filter by category"
      className="flex flex-wrap gap-2"
    >
      {OPTIONS.map((option) => {
        const isActive = option.slug === active;

        return (
          <button
            key={option.slug}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.slug)}
            className={`min-h-10 rounded-full px-3.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground ${
              isActive
                ? "bg-foreground font-medium text-background"
                : "border border-foreground/15 text-foreground/70 hover:border-foreground/30 hover:text-foreground"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
