# AGENTS.md: Sharkny

Sharkny is a social gaming platform (track games, review them, build lists, follow friends). Gaming only. **Read `docs/brief.md` first**: it has the product, rules, palette and decisions. This file is the working agreement for coding agents.

## Who does what
- **Frontend (you, Codex):** all pages, components, styling, routing, forms, loading and empty states, responsive layouts. You work against **mock data**.
- **Backend (done separately, later):** Supabase schema, security rules, Edge Functions (IGDB), real data functions, auth wiring. **Do not write backend code.** Do not edit `supabase/`.
- The two sides meet at **one file: `src/lib/api/index.ts`** (the `SharknyApi` interface) and **`src/lib/types.ts`**. Do not change either without asking the owner; if you need a new function or field, list it in `docs/api-requests.md` and mock it.

## Stack (fixed)
Next.js (App Router) + TypeScript (strict) + Tailwind CSS + TanStack Query + Zod. Use `next/font` for Space Grotesk and Inter. Package manager: npm. Node 20+.

Notes from the foundation step: fonts are loaded with `next/font/local` from the `@fontsource-variable/*` packages (no network needed at build). The app uses Next.js 16 with `cacheComponents` on: during prerender you must not read `new Date()`, `Math.random()` or request data outside a `<Suspense>` boundary or a client component. Tailwind v4: tokens live in `src/app/globals.css` under `@theme` (classes like `bg-surface-1`, `text-muted`, `border-line`, `bg-accent`). The phone breakpoint is Tailwind's `md` = 700px (phone is below it).

First-time setup (only if the app does not exist yet):
```
npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
npm i @tanstack/react-query zod lucide-react clsx
```

## Data rules (most important)
1. Components and pages import data functions **only** from `@/lib/api`. Never import `@supabase/*` in components or pages.
2. Implement `src/lib/api/mock.ts` (class or object implementing `SharknyApi`) with realistic fake data (use the sample names from the designs: Mira, Yazan, Hades, Celeste, Elden Ring...). Make it behave: adding a game to the library should show up in the library page, following should change counts, etc. (keep state in memory; resetting on reload is fine). Add small artificial delays (200-500ms) so loading states are visible.
3. `src/lib/api/index.ts` already holds the interface. Add a small `getApi()` in a new file `src/lib/api/client.ts` that returns the mock when `NEXT_PUBLIC_USE_MOCKS=true` (default). The real `supabase.ts` is added later by the backend work.
4. Use TanStack Query hooks in `src/features/<feature>/hooks.ts` that wrap `getApi()` calls. Components use the hooks.
5. Rating is an integer 1..10 in data, shown as 5 stars with halves (`rating / 2`). Build one reusable `<StarRating />` (read-only and editable with half steps).
6. Validate all forms with Zod. Show inline errors.

## Folder structure
```
src/app/                 routes (see list below)
src/components/ui/       Button, Input, Chip, Pill, Modal/Sheet, Tabs, Switch, Avatar, Toast, StarRating, CoverImage...
src/components/layout/   TopNav, BottomTabBar (phone), Footer, PageShell
src/components/ads/      AdSlot.tsx
src/features/<name>/     feature components + hooks.ts (library, reviews, lists, feed, search, profile, notifications, settings, auth, onboarding)
src/lib/                 types.ts, api/, utils
docs/designs/            REFERENCE IMAGES (desktop and phone). Match them.
docs/design-sources/     HTML sources of every design with exact CSS values (open in a browser; fonts need @fontsource or Google Fonts)
```

## Routes
```
/                      home feed (signed in) or landing (signed out)
/login  /signup  /onboarding (steps 1-3)
/games                 browse + search with filters
/games/[slug]          game page (public, server rendered)
/search?q=             results (tabs: Top, Games, People, Lists)
/u/[username]          profile; tabs via /u/[username]/library | /reviews | /lists | /activity
/u/[username]/followers  /u/[username]/following  (tabs Followers, Following, Mutual)
/lists                 (optional) discover lists
/lists/[id]            list page
/lists/new  /lists/[id]/edit
/settings              (sections Account, Privacy, Notifications, Linked accounts, Blocked users)
/settings/profile      edit profile
/notifications
not-found.tsx          404
```
Public routes (`/games/[slug]`, `/u/[username]/*`, `/lists/[id]`) must be **server components** with `generateMetadata` (title, description, Open Graph). Signed-in actions are client components.

## Design rules (from the brief; images in docs/designs win over your taste)
- Dark theme only. Tokens go into `tailwind.config` / CSS variables: bg `#0B0B0C`, surface-1 `#131315`, surface-2 `#1B1B1E`, surface-3 `#252529`, line `#2B2B30`, line-strong `#3A3A41`, text `#F4F4F5`, muted `#A1A1AA`, accent `#FF6B2C`, accent-light `#FF8450`, accent-soft `rgba(255,107,44,.14)`, accent-ink `#140A04`. Status: playing `#60A5FA`, completed `#4ADE80`, backlog `#A1A1AA`, on hold `#C084FC`, dropped `#F87171`.
- Orange is used sparingly (primary buttons, selected tab/chip, stars, logo). One orange-bordered highlight card per page at most.
- Fonts: Space Grotesk for headings and numbers, Inter for body. Cards radius 16px, buttons radius 10px, min height 44px. Max content width 1280px, side padding 40px (16px on phone).
- Icons: `lucide-react`, stroke style. **No emoji anywhere.** Label icon-only buttons (`aria-label`).
- Every page works at 390px wide. Desktop breakpoint around 700-1024px; phone uses a bottom tab bar (Home, Games, Lists, Profile), the search icon opens a full-screen search, modals become bottom sheets, sidebars stack below the main column.
- Contrast at least 4.5:1, visible focus rings, keyboard-accessible modals (focus trap, Esc closes).
- Cover images: use `next/image`; while no real image exists show the striped placeholder.
- Skeleton loaders for lists and cards, and the designed empty states (empty library, quiet feed, no results), plus `not-found.tsx` with the "This level does not exist" design.

## Ads
Create `<AdSlot name="..." />` in `src/components/ads/AdSlot.tsx`. In development it renders a dashed box labeled ADVERTISEMENT with the size and slot name (as in the designs); in production it will render the Adsterra code (added later). **Reserve the height** so layout never shifts.
Slots: `game-sidebar`, `profile-sidebar`, `home-sidebar`, `search-sidebar`, `list-sidebar` (300x250); native slots `game-reviews`, `feed`, `profile-reviews`, `profile-lists`, `profile-activity`, `search-results`, `list-games`; inline banners `library-inline`, `browse-inline`; `footer` (728x90, 320x100 on phone).
**Never** render ads on: login, signup, onboarding, settings, edit profile, edit list, notifications, dialogs and modals, 404, or while someone is writing something.

## REMOVED feature: "Play together"
The designs still show it in a few places. **Do not build any of it**: the nav link, the phone "Play" tab, the game-page "Play together" tab and sidebar card, the "Find players" button, "Request to join" feed cards, "posted a session" activity, the Play requests tab and "wants to join your session" notification, the "Who can send play requests" setting. Ignore the `play-together` and `post-session` pages (not included).

## Build order (do one step at a time, run `npm run build` and `npm run lint` after each, commit after each)
1. **DONE:** setup, tokens, fonts, `ui/` components (Button, Chip, Pill/StatusPill, Avatar, Switch, Input, Tabs, Modal, StarRating, CoverImage), `TopNav`, `BottomTabBar`, `Footer`, `AdSlot`, `getApi()` + skeleton `mock.ts`. See `/styleguide`. (Still missing: Toast.)
2. Mock data and API (`mock.ts`) with enough data for all pages.
3. DONE: Auth pages (login, signup) and onboarding (3 steps), against the mock session (route group `(auth)`, no nav or ads; mock session defaults to signed in, Log out is in Settings).
4. Game page and Browse Games, search dropdown, full-screen phone search, results page. **DONE**.
5. Add-to-library and Write-a-review modals (bottom sheets on phone).
6. Profile pages (own and other view) with the 5 tabs, edit profile, followers/following lists. **DONE** (mock data; pages with no ads live in the `(plain)` route group).
7. Home feed, notifications, lists. **DONE** (feed on the home page for signed-in users, notifications page in the `(plain)` group, lists with create/edit/delete).
8. DONE: Settings, dialogs (report, request a game, confirms), empty states, 404.
9. Polish: loading and error states, keyboard and screen-reader pass, 390px pass, metadata for public pages.
10. Real Supabase backend. **Schema DONE** (`supabase/migrations`, see `docs/backend-notes.md`); still to do: Edge Functions (IGDB, media-upload), `supabase.ts`, replace mocks.
11. Posts (after step 10): text posts with optional game tag, images (compressed in the browser to about 250 KB WebP, max 1600px), likes and comments, mixed into the feed with filters All / Posts / Activity. Images are stored on Cloudflare R2 (free egress), uploaded through a Supabase Edge Function that returns a one-time upload URL (R2 keys never reach the browser); the database keeps only the image URL. Video: links only (YouTube etc.) at first, no uploads. Needs new API functions and a moderation path (report and delete already exist as dialogs).

## Working rules
- Small, runnable steps; commit with clear messages. Do not leave the app broken between commits.
- Do not add libraries beyond the stack without asking. Do not add features not in the brief.
- No secrets in the repo. Use `.env.local`; `.env.example` lists the variables.
- Put all user-visible strings in one place per feature (`strings.ts`) so translation (Arabic RTL later) is easy.
- When a design is unclear, copy the closest design in `docs/designs/`, check the HTML in `docs/design-sources/`, and note the assumption in `docs/frontend-notes.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
