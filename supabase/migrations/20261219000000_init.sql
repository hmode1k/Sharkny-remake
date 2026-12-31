-- Sharkny initial schema. Gaming only. No "Play together" feature.
-- Rules: RLS on every table. Clients never write activities, notifications or counters: triggers do.

create extension if not exists pg_trgm;
create extension if not exists citext;

-- ---------------------------------------------------------------- enums
create type library_status    as enum ('playing','completed','backlog','on_hold','dropped');
create type list_visibility   as enum ('public','unlisted','private');
create type activity_type     as enum ('started','finished','reviewed','list_created');
create type notification_type as enum ('follow','review_like','list_like','comment','reply','game_request_approved');
create type target_type       as enum ('review','list','activity','comment');
create type report_reason     as enum ('spam','harassment','inappropriate','impersonation','other');
create type request_status    as enum ('pending','approved','rejected');
create type account_provider  as enum ('steam','discord','xbox','playstation','nintendo');
create type audience          as enum ('everyone','followers','me');

-- ---------------------------------------------------------------- helpers
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------------------------------------------------------------- profiles
create table profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  username          citext not null unique check (username ~ '^[a-z0-9_.]{3,20}$'),
  display_name      text   not null default '' check (char_length(display_name) <= 40),
  bio               text   not null default '' check (char_length(bio) <= 160),
  avatar_url        text,
  banner_url        text,
  tags              text[] not null default '{}' check (cardinality(tags) <= 6),
  platforms         text[] not null default '{}',
  is_private        boolean  not null default false,
  library_audience  audience not null default 'everyone',
  show_playing_now  boolean  not null default true,
  onboarded         boolean  not null default false,
  followers_count   int not null default 0,
  following_count   int not null default 0,
  games_count       int not null default 0,
  reviews_count     int not null default 0,
  lists_count       int not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create trigger profiles_updated before update on profiles for each row execute function set_updated_at();
create index profiles_username_trgm on profiles using gin (username gin_trgm_ops);
create index profiles_display_trgm  on profiles using gin (display_name gin_trgm_ops);

-- Create a profile whenever someone signs up.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare base text; candidate text; n int := 0;
begin
  base := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'username',
                 split_part(new.email,'@',1), 'player'), '[^a-zA-Z0-9_.]', '', 'g'));
  if char_length(base) < 3 then base := 'player' || base; end if;
  base := left(base, 16); candidate := base;
  while exists (select 1 from profiles where username = candidate) loop
    n := n + 1; candidate := base || n::text;
  end loop;
  insert into profiles (id, username, display_name, avatar_url)
  values (new.id, candidate,
          coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', candidate),
          new.raw_user_meta_data->>'avatar_url');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- ---------------------------------------------------------------- blocks and follows (needed by access helpers)
create table blocks (
  blocker_id uuid not null references profiles(id) on delete cascade,
  blocked_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create table follows (
  follower_id uuid not null references profiles(id) on delete cascade,
  followee_id uuid not null references profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index follows_followee on follows (followee_id);

create or replace function is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from blocks
                 where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)) $$;

create or replace function is_follower(viewer uuid, owner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from follows where follower_id = viewer and followee_id = owner) $$;

-- Can the current user see this owner's content (reviews, activity, library, lists)?
create or replace function can_view_content(owner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when owner = auth.uid() then true
    when auth.uid() is not null and is_blocked(auth.uid(), owner) then false
    when (select is_private from profiles where id = owner) then
         auth.uid() is not null and is_follower(auth.uid(), owner)
    else true end $$;

create or replace function can_view_library(owner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select can_view_content(owner) and case
    when owner = auth.uid() then true
    else case (select library_audience from profiles where id = owner)
           when 'everyone'  then true
           when 'followers' then auth.uid() is not null and is_follower(auth.uid(), owner)
           else false end
  end $$;

-- ---------------------------------------------------------------- games (cached from IGDB; written only by Edge Functions)
create table games (
  id             bigint generated always as identity primary key,
  igdb_id        bigint unique,
  slug           text   not null unique,
  name           text   not null,
  cover_url      text,
  backdrop_url   text,
  summary        text,
  release_date   date,
  developers     text[] not null default '{}',
  publishers     text[] not null default '{}',
  genres         text[] not null default '{}',
  modes          text[] not null default '{}',
  platforms      text[] not null default '{}',
  screenshots    text[] not null default '{}',
  similar_ids    bigint[] not null default '{}',
  rating_avg     numeric(3,2) not null default 0,   -- 5-star scale
  rating_count   int not null default 0,
  playing_count  int not null default 0,
  fetched_at     timestamptz not null default now(),
  created_at     timestamptz not null default now()
);
create index games_name_trgm on games using gin (name gin_trgm_ops);
create index games_release on games (release_date desc);

-- ---------------------------------------------------------------- library
create table library_entries (
  user_id        uuid   not null references profiles(id) on delete cascade,
  game_id        bigint not null references games(id) on delete cascade,
  status         library_status not null default 'backlog',
  rating         smallint check (rating between 1 and 10),   -- 5 stars with halves: 1..10 = 0.5..5.0
  platform       text,
  hours          numeric(7,1) check (hours >= 0),
  started_on     date,
  finished_on    date,
  share_to_feed  boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  primary key (user_id, game_id)
);
create trigger library_updated before update on library_entries for each row execute function set_updated_at();
create index library_game on library_entries (game_id);
create index library_user_status on library_entries (user_id, status);

-- ---------------------------------------------------------------- reviews
create table reviews (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid   not null references profiles(id) on delete cascade,
  game_id       bigint not null references games(id) on delete cascade,
  body          text   not null check (char_length(body) between 1 and 2000),
  has_spoilers  boolean not null default false,
  platform      text,
  share_to_feed boolean not null default true,
  like_count    int not null default 0,
  comment_count int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, game_id)
);
create trigger reviews_updated before update on reviews for each row execute function set_updated_at();
create index reviews_game_created on reviews (game_id, created_at desc);

-- ---------------------------------------------------------------- lists
create table lists (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references profiles(id) on delete cascade,
  title         text not null check (char_length(title) between 1 and 80),
  description   text not null default '' check (char_length(description) <= 300),
  visibility    list_visibility not null default 'public',
  is_ranked     boolean not null default false,
  item_count    int not null default 0,
  like_count    int not null default 0,
  comment_count int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger lists_updated before update on lists for each row execute function set_updated_at();
create index lists_owner on lists (owner_id);
create index lists_title_trgm on lists using gin (title gin_trgm_ops);

create table list_items (
  list_id   uuid   not null references lists(id) on delete cascade,
  game_id   bigint not null references games(id) on delete cascade,
  position  int    not null default 0,
  note      text   not null default '' check (char_length(note) <= 200),
  added_at  timestamptz not null default now(),
  primary key (list_id, game_id)
);
create index list_items_game on list_items (game_id);

-- ---------------------------------------------------------------- profile pins, linked accounts
create table profile_pins (
  user_id  uuid not null references profiles(id) on delete cascade,
  kind     text not null check (kind in ('game','list')),
  position smallint not null default 0,
  game_id  bigint references games(id) on delete cascade,
  list_id  uuid   references lists(id) on delete cascade,
  primary key (user_id, kind, position),
  check ((kind = 'game' and game_id is not null and list_id is null and position between 0 and 3)
      or (kind = 'list' and list_id is not null and game_id is null and position = 0))
);
create table linked_accounts (
  user_id         uuid not null references profiles(id) on delete cascade,
  provider        account_provider not null,
  handle          text not null check (char_length(handle) between 1 and 60),
  show_on_profile boolean not null default true,
  created_at      timestamptz not null default now(),
  primary key (user_id, provider)
);

-- ---------------------------------------------------------------- social objects
create table activities (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid not null references profiles(id) on delete cascade,
  type       activity_type not null,
  game_id    bigint references games(id) on delete cascade,
  review_id  uuid references reviews(id) on delete cascade,
  list_id    uuid references lists(id) on delete cascade,
  payload    jsonb not null default '{}',
  like_count    int not null default 0,
  comment_count int not null default 0,
  created_at timestamptz not null default now()
);
create index activities_actor_created on activities (actor_id, created_at desc);
create index activities_created on activities (created_at desc);

create table comments (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles(id) on delete cascade,
  target_type target_type not null check (target_type <> 'comment'),
  target_id   uuid not null,
  parent_id   uuid references comments(id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 1000),
  created_at  timestamptz not null default now()
);
create index comments_target on comments (target_type, target_id, created_at);

create table reactions (            -- "like"
  user_id     uuid not null references profiles(id) on delete cascade,
  target_type target_type not null,
  target_id   uuid not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);

create table notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles(id) on delete cascade,
  actor_id   uuid references profiles(id) on delete cascade,
  type       notification_type not null,
  target_type target_type,
  target_id  uuid,
  payload    jsonb not null default '{}',
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user on notifications (user_id, created_at desc);

create table notification_settings (
  user_id uuid not null references profiles(id) on delete cascade,
  kind    text not null check (kind in ('follows','likes_comments','product_news')),
  in_app  boolean not null default true,
  email   boolean not null default false,
  primary key (user_id, kind)
);

create table reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles(id) on delete cascade,
  target_type target_type not null,
  target_id   uuid not null,
  reason      report_reason not null,
  details     text not null default '' check (char_length(details) <= 1000),
  status      text not null default 'open' check (status in ('open','reviewed','dismissed')),
  created_at  timestamptz not null default now()
);

create table game_requests (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 120),
  link       text,
  status     request_status not null default 'pending',
  game_id    bigint references games(id),
  created_at timestamptz not null default now()
);

create table search_history (
  user_id uuid not null references profiles(id) on delete cascade,
  query   text not null check (char_length(query) between 1 and 80),
  created_at timestamptz not null default now(),
  primary key (user_id, query)
);

-- ================================================================ TRIGGERS: counters
create or replace function trg_follow_counts() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update profiles set followers_count = followers_count + 1 where id = new.followee_id;
    update profiles set following_count = following_count + 1 where id = new.follower_id;
    insert into notifications (user_id, actor_id, type, target_type, target_id)
      values (new.followee_id, new.follower_id, 'follow', null, null);
  else
    update profiles set followers_count = greatest(followers_count - 1,0) where id = old.followee_id;
    update profiles set following_count = greatest(following_count - 1,0) where id = old.follower_id;
  end if;
  return null;
end $$;
create trigger follows_counts after insert or delete on follows for each row execute function trg_follow_counts();

create or replace function trg_library_counts() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update profiles set games_count = games_count + 1 where id = new.user_id;
  elsif tg_op = 'DELETE' then
    update profiles set games_count = greatest(games_count - 1,0) where id = old.user_id;
  end if;
  -- recompute game aggregates (5-star scale) and playing count
  update games g set
    rating_avg    = coalesce((select round(avg(rating)::numeric / 2, 2) from library_entries where game_id = g.id and rating is not null), 0),
    rating_count  = (select count(*) from library_entries where game_id = g.id and rating is not null),
    playing_count = (select count(*) from library_entries where game_id = g.id and status = 'playing')
  where g.id = coalesce(new.game_id, old.game_id);
  return null;
end $$;
create trigger library_counts after insert or update of rating, status or delete on library_entries
  for each row execute function trg_library_counts();

create or replace function trg_review_counts() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then update profiles set reviews_count = reviews_count + 1 where id = new.user_id;
  else update profiles set reviews_count = greatest(reviews_count - 1,0) where id = old.user_id; end if;
  return null;
end $$;
create trigger reviews_counts after insert or delete on reviews for each row execute function trg_review_counts();

create or replace function trg_list_counts() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then update profiles set lists_count = lists_count + 1 where id = new.owner_id;
  else update profiles set lists_count = greatest(lists_count - 1,0) where id = old.owner_id; end if;
  return null;
end $$;
create trigger lists_counts after insert or delete on lists for each row execute function trg_list_counts();

create or replace function trg_list_item_counts() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update lists set item_count = (select count(*) from list_items where list_id = coalesce(new.list_id, old.list_id))
   where id = coalesce(new.list_id, old.list_id);
  return null;
end $$;
create trigger list_items_counts after insert or delete on list_items for each row execute function trg_list_item_counts();

-- Likes and comments: counters and notifications.
create or replace function owner_of(t target_type, id uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select case t
    when 'review'   then (select user_id  from reviews    where reviews.id = $2)
    when 'list'     then (select owner_id from lists      where lists.id = $2)
    when 'activity' then (select actor_id from activities where activities.id = $2)
    when 'comment'  then (select user_id  from comments   where comments.id = $2) end $$;

create or replace function trg_reaction() returns trigger language plpgsql security definer set search_path = public as $$
declare t target_type; i uuid; d int; o uuid;
begin
  if tg_op = 'INSERT' then t := new.target_type; i := new.target_id; d := 1;
  else t := old.target_type; i := old.target_id; d := -1; end if;
  if t = 'review'   then update reviews    set like_count = greatest(like_count + d,0) where id = i;
  elsif t = 'list'  then update lists      set like_count = greatest(like_count + d,0) where id = i;
  elsif t = 'activity' then update activities set like_count = greatest(like_count + d,0) where id = i; end if;
  if tg_op = 'INSERT' and t in ('review','list') then
    o := owner_of(t, i);
    if o is not null and o <> new.user_id then
      insert into notifications (user_id, actor_id, type, target_type, target_id)
      values (o, new.user_id, case t when 'review' then 'review_like'::notification_type else 'list_like'::notification_type end, t, i);
    end if;
  end if;
  return null;
end $$;
create trigger reactions_counts after insert or delete on reactions for each row execute function trg_reaction();

create or replace function trg_comment() returns trigger language plpgsql security definer set search_path = public as $$
declare t target_type; i uuid; d int; o uuid; p uuid;
begin
  if tg_op = 'INSERT' then t := new.target_type; i := new.target_id; d := 1;
  else t := old.target_type; i := old.target_id; d := -1; end if;
  if t = 'review'   then update reviews    set comment_count = greatest(comment_count + d,0) where id = i;
  elsif t = 'list'  then update lists      set comment_count = greatest(comment_count + d,0) where id = i;
  elsif t = 'activity' then update activities set comment_count = greatest(comment_count + d,0) where id = i; end if;
  if tg_op = 'INSERT' then
    if new.parent_id is not null then
      p := (select user_id from comments where id = new.parent_id);
      if p is not null and p <> new.user_id then
        insert into notifications (user_id, actor_id, type, target_type, target_id)
        values (p, new.user_id, 'reply', t, i);
      end if;
    end if;
    o := owner_of(t, i);
    if o is not null and o <> new.user_id and o is distinct from p then
      insert into notifications (user_id, actor_id, type, target_type, target_id)
      values (o, new.user_id, 'comment', t, i);
    end if;
  end if;
  return null;
end $$;
create trigger comments_counts after insert or delete on comments for each row execute function trg_comment();

-- ================================================================ TRIGGERS: feed activity
create or replace function trg_library_activity() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not new.share_to_feed then return null; end if;
  if (tg_op = 'INSERT' or old.status is distinct from new.status) then
    if new.status = 'playing' then
      insert into activities (actor_id, type, game_id, payload) values (new.user_id, 'started', new.game_id, jsonb_build_object('platform', new.platform));
    elsif new.status = 'completed' then
      insert into activities (actor_id, type, game_id, payload)
      values (new.user_id, 'finished', new.game_id, jsonb_build_object('platform', new.platform, 'hours', new.hours, 'rating', new.rating));
    end if;
  end if;
  return null;
end $$;
create trigger library_activity after insert or update of status on library_entries for each row execute function trg_library_activity();

create or replace function trg_review_activity() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.share_to_feed then
    insert into activities (actor_id, type, game_id, review_id) values (new.user_id, 'reviewed', new.game_id, new.id);
  end if;
  return null;
end $$;
create trigger review_activity after insert on reviews for each row execute function trg_review_activity();

create or replace function trg_list_activity() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.visibility = 'public' then
    insert into activities (actor_id, type, list_id) values (new.owner_id, 'list_created', new.id);
  end if;
  return null;
end $$;
create trigger list_activity after insert on lists for each row execute function trg_list_activity();

-- ================================================================ ROW LEVEL SECURITY
alter table profiles              enable row level security;
alter table blocks                enable row level security;
alter table follows               enable row level security;
alter table games                 enable row level security;
alter table library_entries       enable row level security;
alter table reviews               enable row level security;
alter table lists                 enable row level security;
alter table list_items            enable row level security;
alter table profile_pins          enable row level security;
alter table linked_accounts       enable row level security;
alter table activities            enable row level security;
alter table comments              enable row level security;
alter table reactions             enable row level security;
alter table notifications         enable row level security;
alter table notification_settings enable row level security;
alter table reports               enable row level security;
alter table game_requests         enable row level security;
alter table search_history        enable row level security;

-- profiles: basic profile is public; only the owner edits. Rows are created by the signup trigger.
create policy profiles_read   on profiles for select using (true);
create policy profiles_update on profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- games: public read. Writes only through Edge Functions (service role bypasses RLS).
create policy games_read on games for select using (true);

-- blocks
create policy blocks_own_read   on blocks for select using (blocker_id = auth.uid());
create policy blocks_own_insert on blocks for insert with check (blocker_id = auth.uid());
create policy blocks_own_delete on blocks for delete using (blocker_id = auth.uid());

-- follows
create policy follows_read   on follows for select using (true);
create policy follows_insert on follows for insert with check (follower_id = auth.uid() and not is_blocked(follower_id, followee_id));
create policy follows_delete on follows for delete using (follower_id = auth.uid() or followee_id = auth.uid());

-- library
create policy library_read   on library_entries for select using (can_view_library(user_id));
create policy library_insert on library_entries for insert with check (user_id = auth.uid());
create policy library_update on library_entries for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy library_delete on library_entries for delete using (user_id = auth.uid());

-- reviews
create policy reviews_read   on reviews for select using (can_view_content(user_id));
create policy reviews_insert on reviews for insert with check (user_id = auth.uid());
create policy reviews_update on reviews for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy reviews_delete on reviews for delete using (user_id = auth.uid());

-- lists (unlisted lists are readable by anyone who has the id)
create policy lists_read   on lists for select
  using (owner_id = auth.uid() or (visibility in ('public','unlisted') and can_view_content(owner_id)));
create policy lists_insert on lists for insert with check (owner_id = auth.uid());
create policy lists_update on lists for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy lists_delete on lists for delete using (owner_id = auth.uid());

create policy list_items_read on list_items for select
  using (exists (select 1 from lists l where l.id = list_id
                 and (l.owner_id = auth.uid() or (l.visibility in ('public','unlisted') and can_view_content(l.owner_id)))));
create policy list_items_write on list_items for all
  using (exists (select 1 from lists l where l.id = list_id and l.owner_id = auth.uid()))
  with check (exists (select 1 from lists l where l.id = list_id and l.owner_id = auth.uid()));

-- pins and linked accounts
create policy pins_read  on profile_pins for select using (can_view_content(user_id));
create policy pins_write on profile_pins for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy linked_read  on linked_accounts for select
  using (user_id = auth.uid() or (show_on_profile and can_view_content(user_id)));
create policy linked_write on linked_accounts for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- activities: read-only for clients (triggers write them)
create policy activities_read on activities for select using (can_view_content(actor_id));

-- comments and reactions
create policy comments_read   on comments for select using (auth.uid() is null or not is_blocked(auth.uid(), user_id));
create policy comments_insert on comments for insert with check (user_id = auth.uid());
create policy comments_update on comments for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy comments_delete on comments for delete using (user_id = auth.uid());
create policy reactions_read   on reactions for select using (true);
create policy reactions_insert on reactions for insert with check (user_id = auth.uid());
create policy reactions_delete on reactions for delete using (user_id = auth.uid());

-- notifications: owner reads, marks read, deletes. Triggers insert.
create policy notif_read   on notifications for select using (user_id = auth.uid());
create policy notif_update on notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notif_delete on notifications for delete using (user_id = auth.uid());
create policy notif_settings on notification_settings for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- reports, requests, search history: own rows only (admins use the service role)
create policy reports_insert on reports for insert with check (reporter_id = auth.uid());
create policy reports_read   on reports for select using (reporter_id = auth.uid());
create policy requests_insert on game_requests for insert with check (user_id = auth.uid());
create policy requests_read   on game_requests for select using (user_id = auth.uid());
create policy search_hist on search_history for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ================================================================ SEARCH FUNCTIONS (people and lists; games go through the Edge Function)
create or replace function search_people(q text, lim int default 10)
returns setof profiles language sql stable as $$
  select * from profiles
  where username % q or display_name % q or username ilike q || '%' or display_name ilike '%' || q || '%'
  order by greatest(similarity(username::text, q), similarity(display_name, q)) desc, followers_count desc
  limit least(lim, 50) $$;

create or replace function search_lists(q text, lim int default 10)
returns setof lists language sql stable as $$
  select * from lists
  where visibility = 'public' and (title % q or title ilike '%' || q || '%')
  order by similarity(title, q) desc, like_count desc
  limit least(lim, 50) $$;

create or replace function search_cached_games(q text, lim int default 10)
returns setof games language sql stable as $$
  select * from games
  where name % q or name ilike '%' || q || '%'
  order by similarity(name, q) desc, rating_count desc
  limit least(lim, 50) $$;

-- ================================================================ STORAGE (avatars and banners)
insert into storage.buckets (id, name, public) values ('avatars','avatars',true), ('banners','banners',true)
on conflict (id) do nothing;
create policy "public read images" on storage.objects for select using (bucket_id in ('avatars','banners'));
create policy "own folder upload"  on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars','banners') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder update"  on storage.objects for update to authenticated
  using (bucket_id in ('avatars','banners') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder delete"  on storage.objects for delete to authenticated
  using (bucket_id in ('avatars','banners') and (storage.foldername(name))[1] = auth.uid()::text);
