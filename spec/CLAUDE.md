# hookhub — Product Specification (MVP)

- **Status:** Draft for review
- **Date:** 2026-11-27
- **Scope:** MVP — display and browse curated open-source Claude Code hooks
- **Stack:** Next.js 16.4.6 (App Router), React 19, Tailwind CSS v4

## Contents

1. [Overview](#1-overview)
2. [Who it's for](#2-who-its-for)
3. [Background: what a Claude Code hook is](#3-background-what-a-claude-code-hook-is)
4. [MVP scope](#4-mvp-scope)
5. [Data model](#5-data-model)
6. [Category taxonomy](#6-category-taxonomy)
7. [Page specification](#7-page-specification)
8. [Technical design](#8-technical-design)
9. [Seed dataset](#9-seed-dataset)
10. [Acceptance criteria](#10-acceptance-criteria)
11. [Risks and open questions](#11-risks-and-open-questions)
12. [Roadmap](#12-roadmap)

---

## 1. Overview

hookhub is a browsable directory of open-source [Claude Code hooks](https://code.claude.com/docs/en/hooks).

Claude Code hooks are small, deterministic scripts that run automatically at points in an agent's
lifecycle — before a tool call, when a session starts, when Claude finishes a turn. They are the
mechanism people use to block a destructive `git push`, auto-format a file, get a desktop notification,
or keep a memory of past sessions. Thousands exist, spread across "awesome" lists, single-purpose
repos and blog posts. There is no single place to see what exists and what it does.

**MVP goal:** one page where a visitor can see a curated set of real, working hooks, understand what each
one does in a sentence, and click through to its repository.

**What success looks like:** a Claude Code user lands on the page, scans the grid, filters to the thing
that annoys them (e.g. "security"), opens a repo, and installs it. The MVP is a catalog, not a platform:
no accounts, no submissions, no install flow.

## 2. Who it's for

**Primary — the Claude Code user looking for a fix.** They know the pain ("my agent keeps force-pushing",
"it never tells me when it's done", "it forgets everything between sessions") but not the repo that solves
it. They want to scan options quickly and leave for GitHub.

**Secondary — the hook author.** They want their repo discovered. The MVP serves them passively: accurate
name, description and a direct link. No submission mechanism yet.

**Non-user for MVP:** people who do not use Claude Code. The page assumes familiarity with the tool and
links to the official docs for anyone who needs the primer.

## 3. Background: what a Claude Code hook is

A hook is a script or command registered in `settings.json` that Claude Code runs at a lifecycle event.
The configuration is nested `hooks → event → matcher group → handler`; the handler can be a shell command,
an HTTP endpoint, an MCP tool call, a prompt, or a subagent.

Events group by phase:

- **Session:** `SessionStart`, `SessionEnd`, `Setup`
- **Prompt:** `UserPromptSubmit`, `UserPromptExpansion`
- **Tools:** `PreToolUse`, `PostToolUse`, `PostToolUseFailure`, `PermissionRequest`, `PermissionDenied`
- **Agents:** `SubagentStart`, `SubagentStop`, `TaskCreated`, `TaskCompleted`, `TeammateIdle`
- **Completion:** `Stop`, `StopFailure`
- **Context:** `PreCompact`, `PostCompact`, `InstructionsLoaded`
- **Everything else:** `Notification`, `FileChanged`, `ConfigChange`, `CwdChanged`, `WorktreeCreate`,
  `WorktreeRemove`, and a long tail of newer events

Hooks can block, modify, annotate or merely observe. Exit code `2` blocks and feeds stderr back to Claude;
a JSON payload on stdout can deny a tool call, rewrite its input, or add context. Hooks can live in user,
project, local, managed-policy, plugin and skill scopes.

*This section exists so the spec is readable without prior hook knowledge. It is not a tutorial; the
official reference is the source of truth and is linked from the page.*

## 4. MVP scope

| In scope | Out of scope (see [Roadmap](#12-roadmap)) |
|---|---|
| Single page (route `/`) listing curated hooks | Hook detail pages |
| Card shows name, category, description, repo link | Install instructions or copyable config |
| Category filter chips (single-select, 8 categories + All) | User submissions, accounts, moderation |
| Text search over name and description | Voting, starring, comments |
| Result count and no-results state | Ratings, download or install counts |
| Responsive layout, light and dark | Pagination or infinite scroll (dataset is small) |
| Keyboard and screen-reader accessible | Live GitHub sync (stars, freshness) |
| Static data committed to the repo | Search over README content |
| | Analytics, i18n, SEO landing pages per category |

Explicit non-goals for the MVP: it does not install hooks, generate configs, verify that a hook is safe,
or host any code. It links out. Every claim on the page is limited to what the curator wrote.

## 5. Data model

### 5.1 The `Hook` record

Exactly four stored fields (plus a derived id). Nothing else ships in the MVP.

| Field | Type | Required | Rules |
|---|---|---|---|
| `id` | `string` | yes | kebab-case slug, unique across the dataset, derived from `name` at curation time and stored. Used as React key and future deep-link anchor. |
| `name` | `string` | yes | The project or hook name as its authors use it. 2–50 chars. |
| `category` | `Category` | yes | One of the 8 slugs in [§6](#6-category-taxonomy). Exactly one. |
| `description` | `string` | yes | 1–2 sentences, 40–160 chars, plain language, states what the hook *does* for the user. No marketing copy, no "revolutionary". |
| `repoUrl` | `string` | yes | Absolute `https://github.com/<owner>/<repo>` URL. Must resolve at curation time. |

Example:

```json
{
  "id": "destructive-command-guard",
  "name": "destructive_command_guard",
  "category": "security",
  "description": "Blocks destructive shell, git, database and cloud commands before Claude can run them, using 50+ built-in safety packs.",
  "repoUrl": "https://github.com/Dicklesworthstone/destructive_command_guard"
}
```

### 5.2 Storage and access

- `data/hooks.json` — the dataset. Plain JSON so contributors can edit it without touching code, diffs stay
  readable, and a future GitHub sync can write to the same shape.
- `lib/hooks.ts` — the only module that knows the data shape. Exports:
  - `type Category` — union of the 8 slugs
  - `type Hook` — the record above
  - `CATEGORIES` — ordered metadata array (`slug`, `label`, `blurb`) used by chips and badges
  - `hooks: Hook[]` — typed import of the JSON
  - `filterHooks(hooks, { query, category })` — pure, case-insensitive, AND-combined filter
  - a small validation assertion (see below)

No new dependencies. Validation is a hand-written check, not zod: at module load (i.e. at build time, since
the page is prerendered) assert that every record has all five fields, `category` is a known slug, `id` is
unique, and every `repoUrl` starts with `https://github.com/`. A violation throws, which fails `next build`.
This is the project's only test; it is deliberately cheap.

### 5.3 Deliberately excluded fields

Do not add these yet — nothing on the MVP page consumes them, and speculative fields rot:

- `events` — which lifecycle event(s) the hook fires on. The most likely fifth field later, because it is
  the second thing a user wants to know and it makes a good filter. Excluded now because it is often
  ambiguous for bundles and would double the curation effort.
- `author`, `stars`, `license`, `lastCommit` — sync-able metadata, meaningful only with live updates.
- `install` / `config` snippets — belong to the detail page, which is post-MVP.

## 6. Category taxonomy

Eight fixed categories. The rule: a category describes **what the hook does for you**, not which event it
hooks into (almost every hook is a `PreToolUse` or `Stop` hook; that is not a useful way to browse).

| Slug | Label | Definition | Seed examples |
|---|---|---|---|
| `security` | Security & Guardrails | Blocks or gates dangerous commands, secret access, or sensitive file reads. | destructive_command_guard, cc-safety-net, claude-ignore |
| `formatting` | Formatting & Quality Gates | Formats, lints, type-checks or test-gates the agent's output; blocks "done" without evidence. | claude-biome-end-turn-hook, ruff-claude-hook, Andon |
| `notifications` | Notifications | Tells you when Claude needs attention, finished, or failed — desktop, push, chat. | cc-notifier, claude-code-toast, aily |
| `session` | Session & Memory | Persists or recalls context across sessions and compacts tool output. | claude-memory-compiler, context-mode, Continuous-Claude-v3 |
| `git` | Git & Commits | Guards commits/history or records work alongside commits. | entireio/cli, klaudiush, no-ai-attribution |
| `observability` | Observability & Usage | Logs what the agent did, tracks token spend, or measures savings. | ecotokens, tokendoctor |
| `voice` | Voice & Announcements | Speaks the agent's progress aloud (TTS), locally or via a provider. | heard, claude-code-hooks (voice) |
| `workflow` | Workflow & Orchestration | Prompt rewriting, model routing, stop-gates, multi-agent orchestration. | taskmaster, claude-code-prompt-improver, subagent-tuner |

Rules for using the taxonomy:

1. **One category per hook.** If it genuinely spans two, pick the one that describes the user's motivation
   for installing it. A command blocker that also logs is `security`; the logging is incidental.
2. **Security means "prevents harm"** — destructive commands, secrets, sensitive reads, overwriting someone
   else's edits. A hook that merely enforces a style rule is `formatting`.
3. **A bundle goes where its headline feature is.** A workflow plugin with a safety hook inside is
   `workflow`; a safety tool that ships three guards is `security`.
4. **Bundles qualify** only if hooks are the core of the project, not a side feature.
5. **New categories require a change to this document.** The published taxonomy is a promise to the user;
   do not invent slugs ad hoc.

Target curation balance for the MVP: at least 2 hooks per category (26 seeded, see [§9](#9-seed-dataset)).

## 7. Page specification

### 7.1 Route and layout

- Route: `/` — the only route in the MVP.
- Page container: centered, `max-width: 72rem`, horizontal padding 16px on mobile / 24px on desktop.
- Vertical rhythm: header, controls, result count, grid.

### 7.2 Header

- `h1`: **hookhub** — the only `h1` on the page. Monospace, tight tracking, lowercase.
- Tagline: "Open-source hooks for Claude Code." One line, muted.
- Secondary link, right-aligned on desktop and below the tagline on mobile: "What's a hook? ↗" →
  `https://code.claude.com/docs/en/hooks`, opens in a new tab.

### 7.3 Controls

**Search input**

- Placeholder: `Search hooks…`. `type="search"`, `autoComplete="off"`, `spellCheck={false}`.
- Visually hidden `<label>`: "Search hooks by name or description".
- Filters on every keystroke. No debounce needed at this dataset size (see §8.6 for the threshold).
- Case-insensitive substring match over `name` and `description`. Query is trimmed; empty query = no filter.
- A visible clear button (×) appears when the query is non-empty and resets only the query.

**Category chips**

- One row, wrapping (`flex flex-wrap gap-2`), placed above the search on mobile and beside it on desktop
  if space allows; otherwise stacked.
- Chips: `All` + the 8 categories, in the order of `CATEGORIES` in `lib/hooks.ts`.
- Single-select: exactly one active at a time; `All` is the default. Clicking the active chip returns to
  `All` only via the `All` chip (no toggle-to-none).
- Semantics: `<button type="button" aria-pressed={active}>`. Visible focus ring.

**Combination**

- Search and category combine with AND. The result count and empty state reflect both.

**Result count**

- `aria-live="polite"`, placed between controls and grid: "26 hooks" when unfiltered,
  "3 of 26 hooks" when filtered. Singular form handled ("1 of 26 hooks").

### 7.4 Grid

- `<ul>` of `<li>` cards (or a grid of `<article>` elements inside a list); semantic list, not `role="grid"`.
- Responsive columns: 1 column below `sm`, 2 at `sm`–`lg`, 3 at `lg` and above.
- Gap: 16px mobile, 24px desktop. Cards stretch to equal height per row.
- No animations beyond color transitions on hover/focus.

### 7.5 Card anatomy

Top to bottom:

1. **Category badge** — small pill, category label, colored per category via a single
   `Record<Category, string>` map of Tailwind utility classes (light and dark variants).
2. **Name** — `h2`, semibold, ~1.05rem.
3. **Description** — muted, 2–5 lines, clamped to keep rows even (`line-clamp-4`).
4. **Footer link** — "View repo ↗", an `<a href={repoUrl} target="_blank" rel="noopener noreferrer">`
   with a visually hidden "(opens in a new tab)" suffix.

Card container: subtle border, very subtle background tint, radius ~12px, hover raises border contrast.
The whole card is **not** a link for the MVP — one real link per card keeps the accessibility tree simple
and avoids nested-interactive problems.

### 7.6 States

| State | Trigger | What shows |
|---|---|---|
| Default | always | Header, controls, count, grid |
| Filtered | search and/or category active | Filtered grid, count "N of 26 hooks", active chip pressed |
| No results | query/category yields 0 hooks | Message naming the filters ("No hooks match “git push” in Git & Commits."), plus a **Clear filters** button that resets query and category |
| Empty dataset | `hooks.json` is empty (guard) | Neutral message: "No hooks yet." — controls hidden |

There is no loading state: the page is prerendered with its data and filtering is client-side.
There is no network error state: the page makes no requests.

### 7.7 Responsive behavior

- No horizontal page scroll at 360px width.
- Header stacks; controls stack; chips wrap rather than scroll in the MVP.
- Tap targets ≥ 40px tall for chips and the search field.
- Verify at 360px, 768px, 1440px in both themes.

### 7.8 Accessibility

- One `h1`; each card name is an `h2`; landmarks via `header`/`main`.
- Every control is reachable and operable by keyboard; focus is always visible
  (`focus-visible:outline-2 outline-offset-2`).
- Chips expose state via `aria-pressed`; the search has a programmatic label; the result count is a live region.
- Text contrast ≥ WCAG AA in both themes. The muted description uses at most 30% opacity reduction of the
  foreground; anything lighter must be checked against the background.
- External links carry `rel="noopener noreferrer"` and a screen-reader hint about the new tab.
- Color is never the only signal: the active chip also gains weight/border, the badge always carries its label.

### 7.9 Visual direction

Restrained developer-tool aesthetic: monospace wordmark, generous whitespace, no illustrations, no gradient
hero. Reuse the existing theme in `app/globals.css` (background, foreground, Geist Sans / Geist Mono).
Use foreground-opacity utilities (`border-foreground/10`, `text-foreground/60`) instead of new CSS tokens;
category colors live only in the badge map. Keep the page legible with a single accent color per badge.

## 8. Technical design

### 8.1 Rendering model

- `app/page.tsx` is a **Server Component**. It imports `hooks` and `CATEGORIES` from `lib/hooks.ts` (a plain
  module import — Next prerenders predictable values, including static imports, into the static shell) and
  renders the header plus `<HookBrowser hooks={hooks} />`.
- `HookBrowser` is the **only** `"use client"` component. It owns query/category state, computes the filtered
  list with `filterHooks`, and renders chips, search, count, grid and empty states.
- Because there is no dynamic data, no request-time API and no `searchParams` read, the route needs **no**
  `"use cache"`, **no** `<Suspense>` boundary and **no** `export const instant = false`. It is fully
  prerendered as part of the static shell under `cacheComponents` + `partialPrefetching`. Do not add these
  reflexively; adding `searchParams` later is what would force dynamic rendering and a Suspense boundary.
- Filter state is React state, not URL query params (see [§12](#12-roadmap)). This keeps the page static and
  shareable-URL support can be added deliberately later.

### 8.2 Component and module files

| Path | Kind | Responsibility |
|---|---|---|
| `data/hooks.json` | data | The 26 curated records |
| `lib/hooks.ts` | module | Types, `CATEGORIES`, typed `hooks`, `filterHooks`, build-time validation |
| `lib/category-styles.ts` | module | `Record<Category, string>` badge classes |
| `components/hook-browser.tsx` | client | Filter/search state, controls, count, grid, empty states |
| `components/category-chips.tsx` | presentational | Chip row; takes `active`, `onChange`, `counts` |
| `components/hook-card.tsx` | presentational | One card; takes a `Hook` |
| `app/page.tsx` | server | Page shell: header, main, `<HookBrowser>` |
| `app/layout.tsx` | server | Update `metadata` title/description only |
| `app/globals.css` | styles | Unchanged unless contrast fixes are needed |

Presentational components carry no directive; they render wherever they are imported. They must not import
server-only APIs so they stay usable inside the client boundary.

### 8.3 Interactions

- `filterHooks(list, { query, category })` — pure and unit-testable by inspection:
  - `query`: `trim().toLowerCase()`; match if `name.toLowerCase()` or `description.toLowerCase()` includes it.
  - `category`: `"all"` means no filter; otherwise exact match on the slug.
  - Both conditions must hold (AND).
- Chip click sets the category. Clear button in search resets the query. "Clear filters" resets both.
- No sorting controls: dataset order is the curated order in `data/hooks.json`. Keep related hooks adjacent.
  (Ordering by name or stars is post-MVP.)

### 8.4 SEO and metadata

- `app/layout.tsx` metadata: title `hookhub — open-source Claude Code hooks`, description one sentence
  naming the directory and the official docs.
- Page-level: `h1` and tagline serve as the description; no OG image in the MVP.
- Each card is real HTML with a real link, so the catalog is crawlable.

### 8.5 Performance budget

- All 26 cards are in the prerendered HTML; filtering only re-renders the list client-side.
- No new dependencies. No animation library, no UI kit, no icon package (the `↗` is a text glyph).
- Target: client JS for `HookBrowser` in the low tens of KB; page interactive within one frame after hydration.

### 8.6 Known scaling limits

- Filters run synchronously on every keystroke. At ~500 hooks, switch to `useDeferredValue` or a 100ms debounce.
- All records are sent to the client. Past a few hundred hooks, move filtering to the server or paginate.

### 8.7 Framework constraints (non-negotiable)

- Next.js 16.4.6 with Cache Components; do not add `runtime` exports or target edge.
- Tailwind v4 runs through Turbopack; theme values go in `app/globals.css`, never a Tailwind JS config.
- Use the generated `LayoutProps<"/">` type in the root layout; do not hand-write `children` types.
- Path alias `@/*` maps to the repo root (`@/lib/hooks`, `@/components/hook-card`).
- The starter `app/page.tsx` content and unused `public/*.svg` assets are disposable; delete them with the
  first implementation commit.

## 9. Seed dataset

26 hand-curated hooks, at least two per category. Every repo existed and was reachable on 2026-11-27.
Descriptions are written for this catalog (they are not the repos' own taglines) and must state what the
hook does for the user.

| # | Name | Category | Description | Repo |
|---|---|---|---|---|
| 1 | destructive_command_guard | security | Blocks destructive shell, git, database and cloud commands before Claude can run them, using 50+ built-in safety packs. | https://github.com/Dicklesworthstone/destructive_command_guard |
| 2 | cc-safety-net | security | Blocks destructive git and filesystem commands, and attempts to read sensitive files, before a tool call runs. | https://github.com/kenryu42/cc-safety-net |
| 3 | claude-ignore | security | Stops Claude from reading files that match your `.claudeignore` patterns, the way `.gitignore` works. | https://github.com/li-zhixin/claude-ignore |
| 4 | tool-gate-hook | security | Applies TOML rules to allow, deny or prompt on each tool call, and logs every decision it makes. | https://github.com/kornysietsma/tool-gate-hook |
| 5 | agent-guard | security | Blocks `.env` reads and secret-like writes in real time, with gitleaks plus git and CI backstops. | https://github.com/JeongJaeSoon/agent-guard |
| 6 | eslint-plugin-ai-guard | formatting | Feeds ESLint findings back to the agent after edits and blocks completion when a change weakens tests. | https://github.com/ai-guard-dev/eslint-plugin-ai-guard |
| 7 | ruff-claude-hook | formatting | Runs Ruff linting and formatting automatically on the Python files Claude writes. | https://github.com/TMYuan/ruff-claude-hook |
| 8 | sloppy | formatting | Static analysis for the PHP debt AI agents leave behind, run as Claude Code hooks with a deterministic fix pass. | https://github.com/Heyosseus/sloppy |
| 9 | Andon | formatting | Stop hooks that keep the agent from claiming work is done without proof, turning each defect into a permanent check. | https://github.com/PrimeFoldTools/Andon |
| 10 | cc-notifier | notifications | Sends smart macOS and push notifications when Claude needs attention or finishes a task. | https://github.com/trentmcnitt/cc-notifier |
| 11 | claude-code-toast | notifications | A Notification hook that shows a macOS toast when Claude is waiting on you. | https://github.com/eyalzh/claude-code-toast |
| 12 | aily | notifications | Sends Claude Code notifications to Discord, with one thread per tmux session. | https://github.com/jiunbae/aily |
| 13 | claude-memory-compiler | session | Captures sessions and compiles them into a cross-referenced knowledge base that evolves with the codebase. | https://github.com/coleam00/claude-memory-compiler |
| 14 | context-mode | session | Keeps tool output out of the context window using a local sandbox and SQLite full-text search. | https://github.com/mksglu/context-mode |
| 15 | Continuous-Claude-v3 | session | Hooks that maintain state across sessions with ledgers and handoffs, and run MCP calls without polluting context. | https://github.com/parcadei/Continuous-Claude-v3 |
| 16 | entireio/cli | git | Captures agent sessions alongside your commits, creating a searchable record of how the code was written. | https://github.com/entireio/cli |
| 17 | klaudiush | git | A validation dispatcher that enforces git workflow standards, commit message conventions and code quality rules. | https://github.com/smykla-skalski/klaudiush |
| 18 | no-ai-attribution | git | Blocks AI attribution trailers and "generated with" footers from landing in commits, pull requests and issues. | https://github.com/the-mentor/no-ai-attribution |
| 19 | ecotokens | observability | Compresses shell output and file reads before they reach the model, and tracks the dollars saved. | https://github.com/hansipie/ecotokens |
| 20 | tokendoctor | observability | Replays your past sessions to show where tokens were wasted, then applies the savings you choose. | https://github.com/localixai/tokendoctor |
| 21 | heard | voice | Reads a spoken summary of your agent's progress aloud when it finishes, fails or needs approval, running locally. | https://github.com/heardlabs/heard |
| 22 | claude-code-hooks (voice) | voice | Gives each hook event its own spoken announcement. | https://github.com/shanraisshan/claude-code-hooks |
| 23 | taskmaster | workflow | A Stop hook that keeps the agent working until every plan item and user request is complete. | https://github.com/blader/taskmaster |
| 24 | oh-my-agent | workflow | Installs domain presets, project hooks and parallel workflows with test gates for Claude Code. | https://github.com/first-fluke/oh-my-agent |
| 25 | claude-code-prompt-improver | workflow | Rewrites loose prompts into precise ones before Claude ever sees them. | https://github.com/severity1/claude-code-prompt-improver |
| 26 | subagent-tuner | workflow | Picks the model and reasoning effort for every subagent a session spawns. | https://github.com/Kruhlikau/subagent-tuner |

**Curation rules**

- The repo must ship at least one hook that works with Claude Code; collections qualify only if hooks are
  central to the project.
- The hook must still be installable today: repo public, not archived, default branch present.
- One entry per repo. Prefer the repo that owns the hook over a fork or a list that mentions it.
- Descriptions are limited to what the repo's own documentation supports. No claims about safety,
  performance or popularity that the repo does not make.
- Re-check every link before each release; record the check date in the PR.

## 10. Acceptance criteria

Implementation is done when all of these pass by inspection in the dev server and a production build:

- [ ] `/` renders all 26 seeded hooks in a 3-column grid on desktop, 2 on tablet, 1 on a 360px viewport.
- [ ] Each card shows badge, name, description and a repo link; every link points at the right repo and
      opens in a new tab.
- [ ] Category chips: `All` selected by default; selecting a chip filters instantly; exactly one chip is
      pressed at a time; `All` restores the full list.
- [ ] Search is case-insensitive, matches name and description, ignores surrounding whitespace, and composes
      with the active category (AND).
- [ ] Result count is accurate in all combinations and announced politely; singular wording is correct.
- [ ] A query with no matches shows the no-results message naming the filters, and **Clear filters** restores
      the default state.
- [ ] Keyboard-only navigation can reach the search, every chip and every repo link, with visible focus.
- [ ] Light and dark themes both meet contrast targets; no horizontal scroll at 360px.
- [ ] `npm run build` succeeds, the route is prerendered as static (no Suspense fallback, no dynamic marker),
      and `npm run lint` is clean.
- [ ] `data/hooks.json` validation passes; duplicating an `id` or using an unknown category fails the build.
- [ ] The page ships no network requests for hook data and no new npm dependencies.

## 11. Risks and open questions

| Risk | Impact | Mitigation |
|---|---|---|
| Link rot — curated repos get renamed, archived or deleted | Broken catalog | Link check before every release; record check date; roadmap adds automated checks |
| Staleness — descriptions drift as repos evolve | Misleading catalog | Descriptions describe stable core behavior; roadmap adds sync with `lastCommit` |
| Taxonomy drift — the ecosystem outgrows 8 categories | Awkward fits, `workflow` becomes a junk drawer | Categories are fixed by this spec; revisit quarterly, not ad hoc |
| Curation bias — the seed favors popular/loud projects | Directory feels like a popularity contest | Document curation rules; accept submissions post-MVP |
| No automated tests | Regressions slip | Build-time data validation + manual acceptance checklist; Playwright later |
| Scope creep toward a platform | MVP never ships | This document is the scope boundary; everything else is in §12 |
| Legal — descriptions or names imply endorsement | Trademark/attribution issues | Link out only; no copying of README text; neutral, factual copy |

Open questions (do not block the MVP):

1. Should the wordmark be literal lowercase "hookhub" or a stylized logo? (Assume text for MVP.)
2. Do we want a "recently added" ordering or strict curated order? (Assume curated order.)
3. Is a "last checked" date worth surfacing on the page? (Assume no; keep it in the data PR.)
4. Hosting target — Vercel assumed; no runtime requirements, so any static host works.

## 12. Roadmap

Post-MVP, in rough order of leverage:

1. **Hook detail pages** (`/hooks/[id]`) — install snippet, JSON config preview with copy button, which
   events it fires on, prerequisites, linked docs. This is the highest-value next step.
2. **Shareable filter URLs** — move query/category into `searchParams`; this makes `/` dynamic and requires
   a Suspense boundary around the filtered list.
3. **`events` field + filter** — "show me everything that runs on `PreToolUse`".
4. **GitHub sync at build time** — stars, last commit, license, archived flag; drop dead entries automatically.
5. **Submission flow** — a form that opens a PR or an issue with the validated record shape; moderation queue.
6. **Search over README content** and per-hook keywords.
7. **Related hooks** and tag pages; RSS feed of additions.
8. **Voting/starring** (only if the catalog proves useful first).

Deliberately not planned: hosting hook code, one-click installs that modify a user's settings, accounts.
hookhub's job is discovery; installation stays with the repo's own instructions.

---

## Appendix: reference links

- Claude Code hooks reference — https://code.claude.com/docs/en/hooks
- Hooks guide — https://code.claude.com/docs/en/hooks-guide
- Community curated list used for seed discovery — https://github.com/loqimean/awesome-claude-code-hooks
- This repo's project instructions — `CLAUDE.md`
