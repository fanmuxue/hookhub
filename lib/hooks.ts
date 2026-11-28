import rawHooks from "@/data/hooks.json";

export const CATEGORIES = [
  { slug: "security", label: "Security & Guardrails" },
  { slug: "formatting", label: "Formatting & Quality Gates" },
  { slug: "notifications", label: "Notifications" },
  { slug: "session", label: "Session & Memory" },
  { slug: "git", label: "Git & Commits" },
  { slug: "observability", label: "Observability & Usage" },
  { slug: "voice", label: "Voice & Announcements" },
  { slug: "workflow", label: "Workflow & Orchestration" },
] as const;

export type Category = (typeof CATEGORIES)[number]["slug"];

export type FilterCategory = Category | "all";

export type Hook = {
  id: string;
  name: string;
  category: Category;
  description: string;
  repoUrl: string;
};

const REQUIRED_FIELDS = [
  "id",
  "name",
  "category",
  "description",
  "repoUrl",
] as const;

const CATEGORY_SLUGS: ReadonlySet<string> = new Set(
  CATEGORIES.map((category) => category.slug),
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Build-time guard for data/hooks.json. Throws during prerendering, which
 * fails `next build` instead of shipping a broken catalog.
 */
export function assertValidHooks(value: unknown): asserts value is Hook[] {
  if (!Array.isArray(value)) {
    throw new Error("data/hooks.json must contain an array of hooks.");
  }

  const seenIds = new Set<string>();

  value.forEach((entry, index) => {
    if (!isRecord(entry)) {
      throw new Error(`data/hooks.json: entry ${index} is not an object.`);
    }

    for (const field of REQUIRED_FIELDS) {
      const fieldValue = entry[field];
      if (typeof fieldValue !== "string" || fieldValue.trim() === "") {
        throw new Error(
          `data/hooks.json: entry ${index} is missing a non-empty "${field}".`,
        );
      }
    }

    const { id, category, repoUrl } = entry as {
      id: string;
      category: string;
      repoUrl: string;
    };

    if (!CATEGORY_SLUGS.has(category)) {
      throw new Error(
        `data/hooks.json: "${id}" uses unknown category "${category}".`,
      );
    }

    if (seenIds.has(id)) {
      throw new Error(`data/hooks.json: duplicate id "${id}".`);
    }

    if (!repoUrl.startsWith("https://github.com/")) {
      throw new Error(
        `data/hooks.json: "${id}" has a repoUrl that is not a GitHub URL.`,
      );
    }

    seenIds.add(id);
  });
}

const data: unknown = rawHooks;
assertValidHooks(data);

export const hooks: Hook[] = data;

export type HookFilter = {
  query: string;
  category: FilterCategory;
};

export function filterHooks(
  list: Hook[],
  { query, category }: HookFilter,
): Hook[] {
  const needle = query.trim().toLowerCase();

  return list.filter((hook) => {
    if (category !== "all" && hook.category !== category) {
      return false;
    }

    if (needle === "") {
      return true;
    }

    return (
      hook.name.toLowerCase().includes(needle) ||
      hook.description.toLowerCase().includes(needle)
    );
  });
}

export function categoryLabel(category: Category): string {
  return (
    CATEGORIES.find((candidate) => candidate.slug === category)?.label ??
    category
  );
}
