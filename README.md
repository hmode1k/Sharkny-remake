# Sharkny

Social gaming platform: track games, write reviews, build lists, follow friends.

- Product, rules and decisions: `docs/brief.md`
- Agent instructions: `AGENTS.md`
- Designs (desktop + phone PNG): `docs/designs/`; HTML sources: `docs/design-sources/`
- Database: `supabase/migrations/` (tested against Postgres 16)
- Data contract between UI and backend: `src/lib/api/index.ts`, `src/lib/types.ts`

## Backend setup (when ready)
1. Create a Supabase project. Install the Supabase CLI. `supabase link`.
2. `supabase db push` applies the migration.
3. Create a Twitch app for IGDB and put the keys into the Edge Function secrets (never the frontend).

## Run it
```
npm install
npm run dev        # http://localhost:3000, style guide at /styleguide
npm run build && npm run lint
```
