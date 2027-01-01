# Backend notes

## Apply the schema
Run the files in `supabase/migrations/` in name order (Supabase Dashboard > SQL Editor, one file at a time, or `supabase db push`). Do not skip the `posts_enums` file: new enum values must be committed before the next file uses them.
The three files were tested on a local Postgres (PGlite) with fake `auth` and `storage` schemas.

## Posts and media (step 11)
- A post = text (up to 2000 chars) + optional game tag + up to 4 images OR one video link. Likes and comments use the shared `reactions` and `comments` tables with `target_type = 'post'`. Each post also creates a `posted` row in `activities`, so the existing feed query keeps working.
- Images: the browser compresses to WebP (max 1600px, about 250 KB), asks the `media-upload` Edge Function for a one-time upload URL, PUTs the file to Cloudflare R2, then inserts `post_media` with `storage_key` (`<user_id>/posts/<uuid>.webp`). The database stores the key, never the URL; the app builds the URL from `NEXT_PUBLIC_MEDIA_BASE_URL`.
- Edge Function `media-upload` (to build): checks the user is signed in and `can_post()`, enforces a daily quota (count `media_uploads` of the last 24 h), inserts into `media_uploads`, returns a presigned R2 PUT URL limited to that key, content type and size. A second scheduled function deletes R2 objects listed in `media_deletions` and unattached `media_uploads` older than 24 h.
- Video links only (YouTube, Vimeo, Twitch, Streamable); the database enforces the host list. No video uploads.
- Moderation: `profiles.role` (`user`, `moderator`, `admin`; set by hand in the dashboard), `profiles.suspended_until` blocks posting and commenting, `moderate_post(id, hide)` hides a post, moderators can delete posts, comments and close reports.

## Security fixes in the second migration
- Clients can no longer edit their own counters, role or suspension (before-update triggers).
- Comments and likes respect private profiles, blocks and hidden posts (`can_view_target`).
