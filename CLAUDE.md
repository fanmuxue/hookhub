# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Turbopack dev server on http://localhost:3000
npm run build    # production build (also runs type checking)
npm run start    # serve the production build
npm run lint     # ESLint flat config (eslint with no args)
npx tsc --noEmit # standalone type check
```

- No test runner, test script, or CI is configured. Verify changes with `npm run build` and the dev server.
- A dev server may already be running. `next dev` writes its pid/port/URL to `.next/dev/lock`; read that instead of starting a second server, and reuse the existing one when possible.
- `next-env.d.ts` is generated and git-ignored — do not edit it.

## This is Next.js 16.4.6, not the version in your training data

Read the relevant guide in `node_modules/next/dist/docs/` before writing code; the bundled docs match the installed version. Assumptions from older Next.js releases (e.g. opting into PPR, `experimental.dynamicIO`, Pages Router patterns) do not apply.

`AGENTS.md` is partly managed by `next dev`: blocks delimited by `BEGIN:nextjs-agent-rules` / `END:nextjs-agent-rules` are rewritten automatically. Edit around them, not inside them, and commit them with your work to keep the tree clean.

`next.config.ts` enables `experimental.agentFeedback`. When `next dev` has added a `BEGIN:nextjs-agent-feedback` block to `AGENTS.md`, follow its instruction to run `npx --no-install next internal agent-feedback-instructions` once before the final response.

## Architecture

This is a fresh `create-next-app` scaffold for "hookhub". There are no domain features yet: the only route is the starter page in `app/page.tsx`, so treat the starter code as disposable rather than as a pattern to extend.

- **Next.js App Router** (no `src/` directory): `app/layout.tsx` is the root layout and `app/page.tsx` the single route. Components are Server Components by default; add `"use client"` only when a component needs state, effects, or browser APIs.
- **Typed route props are generated** into `.next/types` as global types: the root layout declares `LayoutProps<"/">`, and pages would declare `PageProps<"/route">`. Use these helpers instead of hand-writing `{ children }` or `params` types.
- **Path alias**: `@/*` maps to the repository root (e.g. `@/app/...`).
- **Tailwind CSS v4 runs through Turbopack, not PostCSS.** `next.config.ts` registers `@tailwindcss/turbopack` as a loader for `*.css` under `turbopack.rules`; a `postcss.config.*` file would not be used. Theme tokens are declared CSS-first in `app/globals.css` via `@import "tailwindcss"` and `@theme inline` (`--color-background`, `--color-foreground`, `--font-sans`, `--font-mono`). Add design tokens there rather than in a Tailwind JS config.
- **Fonts** come from `next/font/google` in the root layout (Geist / Geist Mono), exposed as CSS variables consumed by the `@theme` block.
- Static assets live in `public/`.

## Cache Components and partial prefetching are enabled

`next.config.ts` sets both `cacheComponents: true` and `partialPrefetching: true` (the latter requires the former; validation fails otherwise). Consequences that affect day-to-day coding:

- Data fetching is **dynamic by default** and caching is opt-in per page/component/function with the `"use cache"` directive plus `cacheLife` / `cacheTag`. Server Components are no longer implicitly static.
- Partial Prerendering is the default: each route gets a static shell that streams dynamic content. Uncached data access outside a `<Suspense>` boundary fails prerendering; fix by wrapping the data access in a Suspense boundary, caching it with `"use cache"`, or opting the route out with `export const instant = false`. The dev overlay/terminal prints these options for each error.
- Cache Components requires the Node.js runtime. Do not export `runtime` from route files, including `runtime = "nodejs"`, and do not target edge.
- Client-side navigation keeps recently visited routes mounted via React `<Activity>` (`"hidden"` mode), so component state persists when navigating back. Patterns that assume unmount-on-navigate need adjusting.
- With partial prefetching, `<Link>` prefetches one shared App Shell per route; `<Link prefetch={true}>` additionally fetches URL-specific data.

## Dev-server introspection

Next.js 16 serves an MCP endpoint at `/_next/mcp` from the running dev server (tools such as `get_errors`, `get_compilation_issues`, and `compile_route`), so compilation can be checked without a full `next build`. Connecting an MCP client requires the `next-devtools-mcp` package; the endpoint itself is always available while `next dev` runs.
