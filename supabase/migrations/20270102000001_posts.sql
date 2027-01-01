-- Step 2 of 2: posts with images and video links, moderation roles, security hardening.
-- Images live on Cloudflare R2 (not Supabase Storage). The database stores only the object KEY
-- (`<user_id>/posts/<uuid>.webp`); the app builds the URL from NEXT_PUBLIC_MEDIA_BASE_URL, so changing
-- storage provider later never means rewriting rows. Uploads are issued by an Edge Function (service role),
-- which records each issued key in `media_uploads`; clients can never write that table.

create type media_kind as enum ('image','video_link');

-- ---------------------------------------------------------------- moderation role + protected columns
alter table profiles add column role text not null default 'user' check (role in ('user','moderator','admin'));
alter table profiles add column posts_count int not null default 0;
alter table profiles add column suspended_until timestamptz;   -- set by moderators; blocks posting and commenting

create or replace function is_moderator() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('moderator','admin') from profiles where id = auth.uid()), false) $$;

create or replace function can_post() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null
     and coalesce((select suspended_until is null or suspended_until < now() from profiles where id = auth.uid()), false) $$;

-- Clients (roles anon/authenticated) must not change counters, roles or suspensions, even on their own rows.
-- Triggers and Edge Functions run as other roles, so they pass.
create or replace function protect_columns() returns trigger language plpgsql as $$
begin
  if current_user in ('anon','authenticated') then
    if tg_table_name = 'profiles' then
      new.role := old.role; new.suspended_until := old.suspended_until;
      new.followers_count := old.followers_count; new.following_count := old.following_count;
      new.games_count := old.games_count; new.reviews_count := old.reviews_count;
      new.lists_count := old.lists_count; new.posts_count := old.posts_count;
    else
      new.like_count := old.like_count; new.comment_count := old.comment_count;
      if tg_table_name = 'lists' then new.item_count := old.item_count; end if;
    end if;
  end if;
  return new;
end $$;
create trigger profiles_protect before update on profiles for each row execute function protect_columns();
create trigger reviews_protect  before update on reviews  for each row execute function protect_columns();
create trigger lists_protect    before update on lists    for each row execute function protect_columns();

-- ---------------------------------------------------------------- posts
create table posts (
  id            uuid primary key default gen_random_uuid(),
  author_id     uuid not null references profiles(id) on delete cascade,
  body          text not null default '' check (char_length(body) <= 2000),
  game_id       bigint references games(id) on delete set null,      -- optional game tag
  has_spoilers  boolean not null default false,
  like_count    int not null default 0,
  comment_count int not null default 0,
  hidden_at     timestamptz,                                          -- moderator takedown (row kept for the record)
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger posts_updated before update on posts for each row execute function set_updated_at();
create trigger posts_protect before update on posts for each row execute function protect_columns();
create index posts_author_created on posts (author_id, created_at desc);
create index posts_game_created   on posts (game_id, created_at desc) where game_id is not null;

create table post_media (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references posts(id) on delete cascade,
  user_id     uuid not null references profiles(id) on delete cascade,
  kind        media_kind not null,
  storage_key text,                    -- images: R2 object key
  url         text,                    -- video links: the page URL
  provider    text,                    -- video links: 'youtube' | 'vimeo' | 'twitch' | 'streamable'
  width       int,
  height      int,
  position    smallint not null default 0 check (position between 0 and 3),
  created_at  timestamptz not null default now(),
  unique (post_id, position),
  check (
    (kind = 'image' and storage_key is not null and url is null
       and storage_key like user_id::text || '/posts/%' and width > 0 and height > 0)
    or
    (kind = 'video_link' and url is not null and storage_key is null and provider is not null
       and url ~* '^https://(www\.)?(youtube\.com|youtu\.be|vimeo\.com|twitch\.tv|clips\.twitch\.tv|streamable\.com)/'
       and char_length(url) <= 300)
  )
);
create index post_media_post on post_media (post_id, position);
create unique index post_media_key on post_media (storage_key) where storage_key is not null;

-- A post has up to 4 images OR exactly 1 video link, never both.
create or replace function trg_post_media_rules() returns trigger language plpgsql as $$
declare n int; v int;
begin
  select count(*), count(*) filter (where kind = 'video_link') into n, v from post_media where post_id = new.post_id;
  if n >= 4 then raise exception 'A post can have at most 4 media items'; end if;
  if (new.kind = 'video_link' and n > 0) or (new.kind = 'image' and v > 0) then
    raise exception 'A post has either up to 4 images or one video link';
  end if;
  return new;
end $$;
create trigger post_media_rules before insert on post_media for each row execute function trg_post_media_rules();

-- Ledger of upload URLs handed out by the Edge Function (quota, ownership, cleanup). Service role only.
create table media_uploads (
  key          text primary key,
  user_id      uuid not null references profiles(id) on delete cascade,
  content_type text not null check (content_type in ('image/webp','image/jpeg','image/png')),
  max_bytes    int  not null default 1500000,
  attached     boolean not null default false,
  created_at   timestamptz not null default now()
);
create index media_uploads_user_day on media_uploads (user_id, created_at desc);
alter table media_uploads enable row level security;   -- no policies: clients cannot touch it

-- Objects waiting to be deleted from R2 (a cron Edge Function drains this). Service role only.
create table media_deletions (
  key        text primary key,
  created_at timestamptz not null default now()
);
alter table media_deletions enable row level security;

create or replace function trg_post_media_cleanup() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.storage_key is not null then
    insert into media_deletions (key) values (old.storage_key) on conflict do nothing;
  end if;
  return null;
end $$;
create trigger post_media_cleanup after delete on post_media for each row execute function trg_post_media_cleanup();

create or replace function trg_post_media_attached() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.storage_key is not null then
    update media_uploads set attached = true where key = new.storage_key and user_id = new.user_id;
    if not found then raise exception 'Unknown upload key'; end if;     -- only keys issued to this user can be attached
  end if;
  return null;
end $$;
create trigger post_media_attached after insert on post_media for each row execute function trg_post_media_attached();

-- ---------------------------------------------------------------- counters, feed, notifications
create or replace function trg_post_counts() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then update profiles set posts_count = posts_count + 1 where id = new.author_id;
  else update profiles set posts_count = greatest(posts_count - 1, 0) where id = old.author_id; end if;
  return null;
end $$;
create trigger posts_counts after insert or delete on posts for each row execute function trg_post_counts();

alter table activities add column post_id uuid references posts(id) on delete cascade;
create or replace function trg_post_activity() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into activities (actor_id, type, game_id, post_id, created_at) values (new.author_id, 'posted', new.game_id, new.id, new.created_at);
  return null;
end $$;
create trigger post_activity after insert on posts for each row execute function trg_post_activity();

create or replace function owner_of(t target_type, id uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select case t
    when 'review'   then (select user_id  from reviews    where reviews.id = $2)
    when 'list'     then (select owner_id from lists      where lists.id = $2)
    when 'activity' then (select actor_id from activities where activities.id = $2)
    when 'comment'  then (select user_id  from comments   where comments.id = $2)
    when 'post'     then (select author_id from posts     where posts.id = $2) end $$;

create or replace function trg_reaction() returns trigger language plpgsql security definer set search_path = public as $$
declare t target_type; i uuid; d int; o uuid;
begin
  if tg_op = 'INSERT' then t := new.target_type; i := new.target_id; d := 1;
  else t := old.target_type; i := old.target_id; d := -1; end if;
  if t = 'review'   then update reviews    set like_count = greatest(like_count + d,0) where id = i;
  elsif t = 'list'  then update lists      set like_count = greatest(like_count + d,0) where id = i;
  elsif t = 'activity' then update activities set like_count = greatest(like_count + d,0) where id = i;
  elsif t = 'post'  then
    update posts      set like_count = greatest(like_count + d,0) where id = i;
    update activities set like_count = greatest(like_count + d,0) where post_id = i;   -- keeps "trending" simple
  end if;
  if tg_op = 'INSERT' and t in ('review','list','post') then
    o := owner_of(t, i);
    if o is not null and o <> new.user_id then
      insert into notifications (user_id, actor_id, type, target_type, target_id)
      values (o, new.user_id, case t when 'review' then 'review_like'::notification_type
                                     when 'list'   then 'list_like'::notification_type
                                     else 'post_like'::notification_type end, t, i);
    end if;
  end if;
  return null;
end $$;

create or replace function trg_comment() returns trigger language plpgsql security definer set search_path = public as $$
declare t target_type; i uuid; d int; o uuid; p uuid;
begin
  if tg_op = 'INSERT' then t := new.target_type; i := new.target_id; d := 1;
  else t := old.target_type; i := old.target_id; d := -1; end if;
  if t = 'review'   then update reviews    set comment_count = greatest(comment_count + d,0) where id = i;
  elsif t = 'list'  then update lists      set comment_count = greatest(comment_count + d,0) where id = i;
  elsif t = 'activity' then update activities set comment_count = greatest(comment_count + d,0) where id = i;
  elsif t = 'post'  then
    update posts      set comment_count = greatest(comment_count + d,0) where id = i;
    update activities set comment_count = greatest(comment_count + d,0) where post_id = i;
  end if;
  if tg_op = 'INSERT' then
    if new.parent_id is not null then
      p := (select user_id from comments where id = new.parent_id);
      if p is not null and p <> new.user_id then
        insert into notifications (user_id, actor_id, type, target_type, target_id) values (p, new.user_id, 'reply', t, i);
      end if;
    end if;
    o := owner_of(t, i);
    if o is not null and o <> new.user_id and o is distinct from p then
      insert into notifications (user_id, actor_id, type, target_type, target_id) values (o, new.user_id, 'comment', t, i);
    end if;
  end if;
  return null;
end $$;

-- ---------------------------------------------------------------- row level security
alter table posts      enable row level security;
alter table post_media enable row level security;

create policy posts_read on posts for select
  using ((hidden_at is null and can_view_content(author_id)) or author_id = auth.uid() or is_moderator());
create policy posts_insert on posts for insert with check (author_id = auth.uid() and can_post());
create policy posts_update on posts for update using (author_id = auth.uid() and can_post())
  with check (author_id = auth.uid());
create policy posts_delete on posts for delete using (author_id = auth.uid() or is_moderator());
-- moderators hide posts through this function (they get no general update right)
create or replace function moderate_post(p uuid, hide boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_moderator() then raise exception 'Not allowed'; end if;
  update posts set hidden_at = case when hide then now() else null end where id = p;
end $$;

create policy post_media_read on post_media for select
  using (exists (select 1 from posts p where p.id = post_id));   -- inherits the post's visibility
create policy post_media_insert on post_media for insert
  with check (user_id = auth.uid() and exists (select 1 from posts p where p.id = post_id and p.author_id = auth.uid()));
create policy post_media_delete on post_media for delete
  using (user_id = auth.uid() or is_moderator());

-- Who may see a like/comment target at all (fixes: comments and likes on private or blocked content).
create or replace function can_view_target(t target_type, id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case t
    when 'review'   then exists (select 1 from reviews    x where x.id = $2 and can_view_content(x.user_id))
    when 'list'     then exists (select 1 from lists      x where x.id = $2 and (x.owner_id = auth.uid() or (x.visibility in ('public','unlisted') and can_view_content(x.owner_id))))
    when 'activity' then exists (select 1 from activities x where x.id = $2 and can_view_content(x.actor_id))
    when 'post'     then exists (select 1 from posts      x where x.id = $2 and ((x.hidden_at is null and can_view_content(x.author_id)) or x.author_id = auth.uid()))
    when 'comment'  then exists (select 1 from comments   x where x.id = $2 and can_view_target(x.target_type, x.target_id))
  end $$;

drop policy comments_read   on comments;
drop policy comments_insert on comments;
drop policy reactions_read  on reactions;
drop policy reactions_insert on reactions;
create policy comments_read   on comments for select
  using (can_view_target(target_type, target_id) and (auth.uid() is null or not is_blocked(auth.uid(), user_id)));
create policy comments_insert on comments for insert
  with check (user_id = auth.uid() and can_post() and can_view_target(target_type, target_id) and not is_blocked(auth.uid(), owner_of(target_type, target_id)));
create policy comments_delete_mod on comments for delete using (is_moderator());
create policy reactions_read   on reactions for select using (can_view_target(target_type, target_id));
create policy reactions_insert on reactions for insert
  with check (user_id = auth.uid() and can_view_target(target_type, target_id));

-- Moderators can read and close reports.
create policy reports_mod_read   on reports for select using (is_moderator());
create policy reports_mod_update on reports for update using (is_moderator()) with check (is_moderator());
