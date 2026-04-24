# Rulepack — Frontend Rules (Next.js 15 / TypeScript / Tailwind)

## Stack
- Next.js 15 App Router · React 19 · TypeScript strict · Tailwind CSS · shadcn/ui
- Zustand if global state ever needed (Phase 1: avoid — pass server state via server components)
- Deployed on Vercel · Plausible for analytics

## Component Rules
- Server components by default. `'use client'` only when needed (handlers, hooks, state).
- Explicit prop types via TypeScript interfaces (no PropTypes).
- No inline styles. No CSS modules. Tailwind + `cn()` helper (from `@/lib/cn`).
- shadcn/ui via composition — never fork the primitives; extend with `cn()`.

## Styling Conventions
- Mobile-first: base classes = mobile, `sm:`/`md:`/`lg:` for upscale.
- Typography: `font-sans` default, `font-mono` for code/brand-marks.
- Spacing scale: 4px base. Use 2/3/4/6/8/12/16 units.
- Focus states mandatory on every interactive element (`focus:ring-2 focus:ring-foreground`).
- Reduced motion honored (`motion-reduce:`).

## Accessibility
- Every form input has a label (`<label>` or `aria-label`).
- Every button has discernible text or `aria-label`.
- Landmark elements: `<header>`, `<main>`, `<footer>`, `<nav>`.
- Color contrast AA minimum (WCAG 4.5:1 for body, 3:1 for large).

## Data Fetching
- API routes in `app/api/*` — one feature per folder.
- Server components fetch via typed Supabase client (server-only).
- Client components POST via `fetch` with explicit error handling.
- No direct `fetch` to third-party APIs from client — always via our API route.

## Internationalization
- **Phase 1: English only** (D3 decision, Global-English-first).
- Text in components is English. DACH-Lokalisierung is Phase 2 trigger.
- No hardcoded German strings anywhere in Phase 1 code.

## Performance Budget
- Initial JS bundle <120KB gzipped for landing page.
- Largest Contentful Paint <2.5s on 4G.
- No CSS-in-JS runtime.
- Images: `next/image` only, AVIF/WebP.
- Bundle check on every PR via CI `pnpm build` + `@next/bundle-analyzer` (Phase 2 addition).

## Logging / Errors
- `console.log` is banned in committed code. Use `logger` from `@/lib/logger` (pino wrapper) for server, Sentry `captureMessage` for client.
- Toast errors via shadcn/ui `useToast`. Never `alert()`.

## Testing
- Vitest for unit tests.
- Playwright for E2E (added W8+).
- Component-level tests where logic is non-trivial; skip for pure layout.
