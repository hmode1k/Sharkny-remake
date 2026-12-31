# Sharkny: project brief and build spec

Self-contained handoff. Give this file (and the `Sharkny-design-sources.zip` and design images that came with it) to a new chat or to a coding agent. Nothing from the old chats is needed.

Last updated: 2026-12-19.

---

## 1. What this is

**Sharkny** is being rebuilt **from scratch** as a **social gaming platform**: track the games you play, review them, build lists, follow friends and see what they play.

- The first Sharkny was a tracker for games, movies and TV, built by the owner alone. It is **discarded**. Do not reuse its code and do not suggest fixing it.
- **Gaming only.** Movies and TV are gone.
- One-line pitch: **"Your gaming life, shared with friends: what you play and what you think of it."**
- The owner earns money from **ads** (Adsterra on web), so every page is designed with ad slots.
- Current phase: **designs are finished for v1** (desktop and phone). **No production code has been started.** The next step is to build.

The owner writes informally and is not a native English writer. Keep answers short and clear. They are on a free Claude plan and are sensitive to usage.

## 2. Decisions already made

- Fresh rebuild, gaming only.
- Stack: **React + Supabase (auth + database) + Tailwind.** No custom backend for now. **Android with React Native later.**
- Many pages will be **public** (game pages, profiles, lists), so SEO matters for ad revenue.
- Palette approved: **Graphite + Ember** (near-black and gray, orange accent).
- **"Play together" (finding players, session posts) is REMOVED.** It is not a v1 feature. See section 8 for what to strip from the designs.
- Designs are delivered as **PNG images** rendered from static HTML. Phone versions exist for everything.

## 3. Tech stack and architecture

**Who builds what:** the owner uses **Codex for the frontend** (pages and components against mock data, see `AGENTS.md`) and **Claude for the backend** (Supabase schema, security rules, Edge Functions, hooking the real data into `src/lib/api`). The data contract between them is `src/lib/api/index.ts` and `src/lib/types.ts`.

### Stack
| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js (App Router) on Vercel** (decided) | Public pages need server rendering for SEO. Alternative: Vite plus prerendering. |
| Language | TypeScript | Use Supabase generated types. |
| Styling | Tailwind CSS | Put the design tokens (section 6) in `tailwind.config`. |
| Auth and DB | Supabase (Postgres, Auth, Storage, Realtime, Edge Functions) | |
| Data fetching | TanStack Query | Cache and optimistic updates. |
| Validation | Zod | Same schemas for forms and Edge Functions. |
| Game data | IGDB (preferred) or RAWG, called only from Edge Functions | Cache in own `games` table. |
| Ads | Adsterra (web). AdMob later for Android. | |

### Architecture rules
1. **Separate logic from UI** (`/lib` or `/features/*/api`, hooks, types, Zod schemas in one place; components in another). React Native later reuses the logic, not JSX or Tailwind classes.
2. **One ID per user:** the profile primary key is the auth user id (`profiles.id = auth.users.id`). The old app had two IDs. Never repeat that.
3. **Schema lives in the repo** as Supabase CLI migrations. No manual dashboard changes.
4. **Row Level Security on every table from day one.** Public read only where the page is public.
5. Secrets (IGDB keys, service role) only in Edge Functions or server env. Never in the browser.
6. Activity feed rows are written by **database triggers**, not by the client.
7. Rate limit writes (reviews, comments, follows, reports).

### Game data source: IGDB (decided)
- The owner chose **IGDB** (richer data than RAWG). RAWG may be used later for specific extras only.
- **Limits (from IGDB's official docs):** 4 requests per second; up to 8 requests open at once; going over returns `429 Too Many Requests`. Free, but you need a Twitch account and a registered Twitch app (Client ID and Client Secret). Get a token with `POST https://id.twitch.tv/oauth2/token` (`grant_type=client_credentials`) and send `Client-ID` and `Authorization: Bearer` headers. The token lasts about 60 days, so refresh it server side.
- **Commercial use needs a partnership.** IGDB's docs say the API is free for **non-commercial** use under the Twitch Developer Services Agreement, and that **commercial use requires a partnership** (contact partner@igdb.com). Sharkny shows ads, so treat it as commercial. **Contact IGDB before launch.** A 2020 Twitch staff reply said commercial use was "fine currently" but did not mention ads or give conditions.
- Because of the 4 requests per second limit, **never call IGDB from the browser**. Always go through the Edge Function and cache results in the own `games` table (search results and game details). Queue requests and retry on 429.
- Flow: search box → Edge Function `search-games` (debounced, cached) → upsert into `games` → return rows. Game pages read from `games`; a refresh job updates stale rows.
- Fallback if IGDB refuses commercial use: RAWG (free tier allows commercial use with limits, needs a visible credit link, restricts redistribution) or a paid IGDB-like source.

### Ads
- Slots are defined in a single `<AdSlot name="..." />` component. The component decides size and script by slot name and renders nothing in development.
- Web: Adsterra banners and native ads only. **No popunders, no social bar.**
- Android later: AdMob (Adsterra does not work in React Native).
- Slot list: `game-sidebar`, `profile-sidebar`, `home-sidebar`, `search-sidebar`, `list-sidebar` (300×250); native slots `game-reviews`, `feed`, `profile-reviews`, `profile-lists`, `profile-activity`, `search-results`, `list-games`; inline banners `library-inline`, `browse-inline`; `footer` (728×90, **320×100 on phone**). Followers list uses `profile-sidebar` plus footer.
- **No ads on:** hero areas, login, sign-up, onboarding, settings, edit profile, edit list, notifications, composing anything, dialogs, 404 content area.

### Language
Assumed audience: global, English first. Arabic (RTL) support is possible later. **Open question** (section 11). Write all UI strings through a translation helper from the start so adding Arabic is cheap.

## 4. Features and how to implement them

Status tags: **v1** = first release, **v1.5** = soon after, **later** = future.

### 4.1 Accounts and onboarding (v1)
- Sign in with **email, Google, Discord** (Supabase Auth). Unique `@username` with live availability check (case-insensitive unique index).
- Sign-up creates a `profiles` row by a database trigger on `auth.users`.
- **Onboarding, 3 steps** (all skippable except step 1): (1) avatar, display name, username, bio, platforms; (2) pick at least 3 games you have played, with genre chips (these become library entries with status Completed or "Played"; use Completed unless the design changes); (3) follow suggested players based on the games picked. Finish → home feed. Handle an empty feed gracefully (empty state exists).
- Forgot password, email verification via Supabase.

### 4.2 Profiles (v1)
- Public at `/u/[username]`. Banner, avatar, display name, handle, bio, **tags** (up to 6), stats (Games, Reviews, Lists, Followers, Following), tabs: **Overview, Library, Reviews, Lists, Activity**.
- Overview: **Favorites** (up to 4 pinned games), **Pinned collection** (one list), Currently playing, Recent activity. Sidebar: ad, Linked accounts, Library breakdown bar.
- **Two views of the same page:** own profile (edit buttons, "Make it yours" completion card, visibility labels on linked accounts) and other person (Follow button, notify bell, more menu, "Follows you", "Followed by...", "Games you both play" with "Compare libraries").
- Private profile setting: only approved followers see library, reviews, activity.
- **Linked accounts** (Steam, Discord, Xbox, PlayStation, Nintendo): user-entered handles in v1 (display only); real OAuth/Steam import is v1.5. Each has its own "Show on profile" switch.
- Implementation: `profiles`, `profile_pins`, `linked_accounts`, `tags` stored as text array on profiles. Counts are denormalized and maintained by triggers.

### 4.3 Game pages (v1, public, SEO critical)
- `/games/[slug]`. Hero (backdrop, cover, title, developer, release, platforms, community rating, count), **"Your library" card** (status, half-star rating, platform, hours, Write a review, Add to list), tabs (Overview, Reviews, Screenshots), About and details grid, screenshots, Reviews with sort (Popular, Recent, Friends), sidebar (ad, Friends who play this, Community ratings bars, In lists, Similar games).
- Server render with metadata and structured data. Cache game data.
- Community rating is computed from `library_entries.rating` (materialized view or trigger-maintained columns on `games`).

### 4.4 Library (v1)
- Statuses: **Playing, Completed, Backlog, On hold, Dropped.** **Rating: 5 stars with halves (decided; stored as an integer 1–10 internally)**. Platform, hours played (optional), started and finished dates, "share to my activity feed" checkbox.
- **Add to library pop-up** (status, rating, platform, hours, dates, share, Remove). Only the status is required, so adding is one click. Quick "+ Add" buttons appear in search results, list pages and feed cards.
- Profile Library tab: grid or list, filter chips by status, platform filter, search in library, sort.
- One row per user per game: unique (`user_id`, `game_id`).

### 4.5 Reviews (v1)
- **Write a review pop-up:** star rating, text (max 2000, plain text), spoiler toggle, "played on" platform, share to feed, draft auto-save.
- Spoiler reviews are hidden behind a warning. Likes and comments on reviews. Reviews tab on profiles; sorted list with ratings summary.
- Rule: a review needs a library entry (created automatically if missing).

### 4.6 Follow and social (v1)
- One-way follow. Mutual follows show as friends. Followers / Following / Mutual lists with search, "Follows you" badge, "Follow back".
- Row menu: Remove follower, Block. **Block** hides both sides from each other and blocks follow and comments.
- Private profiles require follow approval (v1.5 if too much).

### 4.7 Home feed (v1)
- Tabs: **Following** and **Trending**, filter chips (All, Library, Reviews, Lists).
- Composer card: "What are you playing?" with **Log a game** and **Write a review** buttons (no free text posts in v1; the feed is system-generated).
- "Continue playing" strip (games with status Playing).
- Activity cards: started playing, finished, rated, reviewed, new list, added to list. Like and comment. Native ad after every 6 to 8 posts.
- Implementation: `activities` table written by triggers on `library_entries`, `reviews`, `lists`. Following feed = activities where actor is followed, paginated by cursor. Trending = score by likes and comments in the last 7 days.
- Sidebar: Who to follow, ad, Trending this week.

### 4.8 Search and discovery (v1)
- **One global search box.** Desktop: dropdown. Empty focus shows Recent and Trending searches. Typing shows grouped **Games, People, Lists** (top 3, 2, 1) and a "See all results" row. Enter opens `/search?q=`.
- **Results page:** tabs Top, Games, People, Lists. Games rows have "+ Add" or "In library". People rows have Follow. "Can't find a game? Request a game" card.
- **Phone:** the search icon opens a full-screen search with the same states.
- **Browse Games** (`/games`): filters (platform, genre, mode, release year, minimum rating), active filter chips, sort, **its own "Search games…" bar** that combines with the filters, 4-column grid, inline banner ad, Load more. On phone the filters are behind a Filters button.
- Implementation: games search through the `search-games` Edge Function; people and lists through Postgres full text plus `pg_trgm`. Debounce 250ms.
- **Request a game** form saves to `game_requests` (name, link); admin adds later.

### 4.9 Lists / collections (v1.5, designed)
- `/lists/[id]`: cover collage, title, description, owner, count, likes, Like, Share, Edit. Ranked or unranked, game rows with optional owner note, "+ Add", comments, sidebar (ad, More from the owner, Similar lists).
- **Create/Edit list:** title, description, visibility (**Public, Unlisted, Private**), ranked toggle, game search and add, drag to reorder, per-game note, delete list.
- Users can **pin one list** to their profile.

### 4.10 Notifications (v1)
- Page with tabs All, Follows, Comments and likes. Unread dot, Mark all as read, "Follow back" action.
- Types: new follower, like on review or list, comment, reply, list saved, game request approved.
- Implementation: `notifications` table written by triggers, delivered with Supabase Realtime. Email notifications (opt-in) later. Push comes with the mobile app.

### 4.11 Settings (v1)
- Sections: Account (email, password, language), Privacy (private profile, who sees the library, show "Playing now"), Notifications (in app and email grid), Linked accounts, Blocked users, Delete account.

### 4.12 Platform basics (v1)
- **Report** (reviews, comments, profiles, lists) with reasons: Spam or ads, Harassment or hate, Inappropriate content, Fake or impersonation, Something else. Stored in `reports`.
- Confirm dialogs: delete review, remove from library, block user, leave without saving.
- Empty states: empty library, quiet feed, no search results. 404 page ("This level does not exist").
- **Admin dashboard (later):** reports queue, game requests, user bans. Not designed yet.

### 4.13 Later
Steam import (owned games and playtime), game communities, badges and yearly recap, recommendations from friends, party chat, browser mini-games with leaderboards (the owner builds browser games elsewhere), ad-free supporter tier, taste-match percentage between users.

## 5. Data model (first pass; no schema written yet)

All tables have RLS. `id` is uuid unless noted. Timestamps `created_at`, `updated_at`.

- `profiles` (id = auth uid, username unique, display_name, bio, avatar_url, banner_url, tags text[], platforms text[], is_private, counts)
- `linked_accounts` (user_id, provider, handle, show_on_profile)
- `profile_pins` (user_id, kind game|list, ref_id, position)
- `games` (id, igdb_id unique, slug unique, name, cover_url, summary, release_date, developers, genres, modes, platforms, rating_avg, rating_count, fetched_at)
- `library_entries` (user_id, game_id, status, rating smallint 1–10, platform, hours, started_on, finished_on) unique(user_id, game_id)
- `reviews` (user_id, game_id, body, has_spoilers, platform, like_count, comment_count)
- `follows` (follower_id, followee_id) unique pair
- `blocks` (blocker_id, blocked_id)
- `activities` (actor_id, type, game_id, ref_id, payload jsonb)
- `comments` (user_id, target_type review|list|activity, target_id, parent_id, body)
- `reactions` (user_id, target_type, target_id)
- `lists` (owner_id, title, description, visibility, is_ranked, like_count)
- `list_items` (list_id, game_id, position, note)
- `notifications` (user_id, type, actor_id, ref, read_at)
- `reports` (reporter_id, target_type, target_id, reason, details, status)
- `game_requests` (user_id, name, link, status)
- `search_history` (user_id, query) optional

## 6. Design system rules (Graphite + Ember)

### Palette
| Token | Hex | Use |
|---|---|---|
| bg | `#0B0B0C` | Page background |
| surface-1 | `#131315` | Cards, panels |
| surface-2 | `#1B1B1E` | Inputs, nested cards |
| surface-3 | `#252529` | Hover, bar tracks, switches off |
| line | `#2B2B30` | Borders, dividers |
| line-strong | `#3A3A41` | Controls, chips |
| text | `#F4F4F5` | Primary text |
| muted | `#A1A1AA` | Secondary text |
| **accent (Ember)** | `#FF6B2C` | Logo, primary buttons, selected tab and chips, stars, highlighted card border |
| accent-light | `#FF8450` | Hover |
| accent-soft | `rgba(255,107,44,.14)` | Selected chip fill |
| accent-ink | `#140A04` | Text on orange |

Status colors (small dots and pills only): Playing `#60A5FA`, Completed `#4ADE80`, Backlog `#A1A1AA`, On hold `#C084FC`, Dropped `#F87171`. Pills: color at 15% fill, full color text. Danger buttons use `#F87171`.

**Orange is used sparingly.** One highlighted card per page may have an orange border (`rgba(255,107,44,.5)`).

### Type, shape, spacing
- Headings and numbers: **Space Grotesk** (500, 700). Body and UI: **Inter** (400, 500, 600).
- Page title 32–56px (28–32px on phone), section heading 20–24px, card heading 18px, body 15px, small 13px.
- Cards radius 16px, 1px line border, 20px padding. Inner cards radius 12px. Buttons radius 10px with **minimum height 44px**. Chips and pills fully rounded.
- Content max width 1280px with 40px side padding (16px on phone). Main column plus 300–380px sidebar; on phone everything stacks (sidebar content goes below).
- Icons: stroke icons (Lucide style), 18px, stroke 2. **No emoji anywhere in the UI.**
- Logo: orange shark-fin glyph plus a wave line, wordmark "sharkny" in Space Grotesk 700.

### Components (as drawn)
Nav (logo, links Home / Games / Lists, search, bell with orange dot, avatar; own avatar has an orange ring on profile pages); primary, secondary, orange-outline and square icon buttons; status picker (5 pills with dots); half-star rating; status pills; cover placeholder (diagonal stripes labeled COVER, replaced by real images); toggles (orange when on); modals (desktop centered, **phone bottom sheets**); tab bar (phone bottom: **Home, Games, Lists, Profile**; search is the top icon); ad slots (dashed boxes labeled ADVERTISEMENT).

### Accessibility and layout rules
Text contrast at least 4.5:1, touch targets at least 44px, labels on icon-only buttons, no tiny gray text on gray, layouts work at 390px width, fixed-width ads must fit (use 320×100 on phone).

## 7. Designs that exist

Desktop PNG files (1360px wide at 1.5×) and phone PNG files (390px at 2×) are named `Sharkny-<page>.png` and `Sharkny-m-<page>.png`. HTML sources are in `Sharkny-design-sources.zip`.

| Page | Desktop file | Phone file |
|---|---|---|
| Palette | Sharkny-palette | n/a |
| Game page | Sharkny-game-page-desktop | Sharkny-game-page-mobile |
| Profile, own | Sharkny-profile-own-desktop | Sharkny-m-profile-own |
| Profile, other person | Sharkny-profile-other-desktop | Sharkny-profile-other-mobile |
| Profile tabs: Library, Reviews, Lists, Activity | Sharkny-profile-library / -reviews / -lists / -activity | Sharkny-m-profile-library / -reviews / -lists / -activity |
| Home feed | Sharkny-home-feed | Sharkny-m-home-feed |
| Search dropdown (empty, typing) | Sharkny-search-dropdown | Sharkny-m-search (full-screen) |
| Search results | Sharkny-search-results | Sharkny-m-search-results |
| Browse Games | Sharkny-browse-games | Sharkny-m-browse-games |
| Add to library pop-up | Sharkny-popup-add-to-library | Sharkny-m-popup-add-to-library |
| Write a review pop-up | Sharkny-popup-write-review | Sharkny-m-popup-write-review |
| Login | Sharkny-login | Sharkny-m-login |
| Sign up | Sharkny-signup | Sharkny-m-signup |
| Onboarding 1, 2, 3 | Sharkny-onboarding-1-profile / -2-games / -3-follow | Sharkny-m-onboarding-1 / -2 / -3 |
| Edit profile | Sharkny-edit-profile | Sharkny-m-edit-profile |
| Followers / Following | Sharkny-followers-list | Sharkny-m-followers-list |
| List page | Sharkny-list-page | Sharkny-m-list-page |
| Create / Edit list | Sharkny-edit-list | Sharkny-m-edit-list |
| Notifications | Sharkny-notifications | Sharkny-m-notifications |
| Settings | Sharkny-settings | Sharkny-m-settings |
| Dialogs (report, request a game, 4 confirms) | Sharkny-dialogs | Sharkny-m-dialogs |
| Empty states | Sharkny-empty-states | Sharkny-m-empty-states |
| 404 | Sharkny-404 | Sharkny-m-404 |

Not designed: admin dashboard, tablet breakpoint, light theme, Arabic RTL, the "Following" tab content of the followers page (same layout), the Edit profile "Add game" picker, the Request a game admin side.

Designs are **placeholders for real data**: sample users (Mira, Yazan), sample games (Hades, Elden Ring, ...) and `COVER` boxes are fake.

## 8. REMOVED: Play together (strip these from the designs)

The feature is gone entirely. The already-drawn pages still show it in these places; **do not build them**:

- **Nav and tab bar:** remove the "Play together" link (desktop) and the "Play" tab (phone). Phone tab bar becomes Home, Games, Lists, Profile.
- **Whole pages:** `Sharkny-play-together`, `Sharkny-post-session` and their phone versions. Delete.
- **Game page:** remove the "Play together" tab and the sidebar "Play together" session cards and "Post a session" button.
- **Home feed:** remove the "Find players" button in the composer, the "Request to join" session post card.
- **Profile Activity tab and overview:** remove "posted a session" activity items and any `Looking for players` cards.
- **Notifications:** remove the "Play requests" tab and the "wants to join your session" item (Accept / Decline).
- **Settings, Privacy:** remove "Who can send play requests".
- **Settings, Notifications grid:** remove the "Play requests" row.
- **Dialogs:** nothing to remove.
- Do not create `lfg_posts` or `lfg_members` tables.

If the owner wants, the remaining designs can be re-rendered without these elements. The HTML sources still contain them.

## 9. Build order (suggested milestones)

1. **Foundation:** repo, Next.js, Tailwind tokens, Supabase project, migrations, RLS, auth (email, Google, Discord), profiles trigger, layout (nav, footer, `AdSlot`).
2. **Games:** IGDB Edge Function, `games` cache, game page (public, SEO), global search (dropdown and results), Browse Games.
3. **Library and reviews:** add-to-library pop-up, library tab, review pop-up, ratings aggregation.
4. **Social:** follow, profiles (own and other), edit profile (pins, tags, linked accounts), followers lists, block and report.
5. **Feed and notifications:** activity triggers, home feed (Following, Trending), notifications with Realtime.
6. **Onboarding, settings, dialogs, empty states, 404.**
7. **Lists** (v1.5), then Steam import, then admin dashboard.
8. **Ads and launch checks:** Adsterra units in every slot, CLS (reserve slot heights), sitemap, robots, credits (RAWG or IGDB), privacy policy and terms pages, cookie consent if needed for ads.
9. Android app with React Native reusing the logic layer; AdMob.

## 10. Rules for whoever builds this

- Follow the design tokens and layouts above. When a design and this brief disagree on Play together, **this brief wins** (the feature is removed).
- Never emit emoji in UI. Always label icon-only buttons.
- Every page must work at 390px.
- Never put ads in the places listed in section 3. Reserve slot height so ads do not shift the layout.
- Write RLS with every migration. Never use the service role key in client code.
- Use the auth user id as the profile id.
- No secrets in the repo. Put IGDB or RAWG keys in environment variables of the Edge Functions.
- Keep UI strings in one translation layer.
- Keep changes small and runnable at each step; test after each milestone.
- Ask the owner before adding anything that is not in this brief.

## 11. Open questions for the owner

- Audience and language: English only at launch, or Arabic (RTL) and English?
- IGDB commercial partnership: will the owner email partner@igdb.com before launch?
- Private profiles and follow approval: v1 or v1.5?
- Onboarding step 2: should picked games be saved as Completed, or a neutral "Played"? (needs a decision on statuses)
- Should the owner re-render the designs without Play together now, or later?

## 12. How the images were made (to repeat or edit)

Static HTML files styled with the tokens above, rendered with **Playwright (Chromium)**. Desktop viewport 1360px at 1.5×; phone 390px at 2×. Fonts load from local `node_modules/@fontsource/inter` and `node_modules/@fontsource/space-grotesk` (`npm i @fontsource/inter @fontsource/space-grotesk` next to the files, or change the `@font-face` rules). The profile file switches views with `?v=own` and `?v=other`. Phone layouts use a `max-width: 700px` media query. Always look at a render before sending and fix clipped or overlapping elements.
