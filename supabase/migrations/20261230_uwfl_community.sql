-- UWFL Community: members-only feed for approved participants.
-- New tables only; no existing table or data is changed.
-- All access goes through the Netlify function "community" with the service key.
-- anon/authenticated have no direct access (RLS enabled, no policies, privileges revoked).
begin;

create table if not exists public.community_photos (
  id uuid primary key default gen_random_uuid(),
  participant_number integer not null,
  path text not null unique,
  bytes integer not null check (bytes > 0 and bytes <= 1572864),
  mime text not null check (mime in ('image/jpeg','image/png','image/webp')),
  width integer,
  height integer,
  post_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  participant_number integer not null,
  author_name text not null,
  kind text not null default 'post' check (kind in ('post','question')),
  body text not null check (char_length(body) between 1 and 2000),
  photo_ids uuid[] not null default '{}' check (cardinality(photo_ids) <= 4),
  hidden boolean not null default false,
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists community_posts_feed on public.community_posts (hidden, created_at desc);
create index if not exists community_posts_author on public.community_posts (participant_number, created_at desc);

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  participant_number integer not null,
  author_name text not null,
  body text not null check (char_length(body) between 1 and 1000),
  hidden boolean not null default false,
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists community_comments_post on public.community_comments (post_id, created_at);

create table if not exists public.community_likes (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  participant_number integer not null,
  created_at timestamptz not null default now(),
  primary key (post_id, participant_number)
);

create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.community_posts(id) on delete cascade,
  comment_id uuid references public.community_comments(id) on delete cascade,
  reporter_number integer not null,
  reason text not null default '' check (char_length(reason) <= 500),
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  check (post_id is not null or comment_id is not null)
);
create unique index if not exists community_reports_once_post on public.community_reports (post_id, reporter_number) where comment_id is null;
create unique index if not exists community_reports_once_comment on public.community_reports (comment_id, reporter_number) where comment_id is not null;

alter table public.community_photos enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;
alter table public.community_likes enable row level security;
alter table public.community_reports enable row level security;
revoke all on public.community_photos, public.community_posts, public.community_comments, public.community_likes, public.community_reports from public, anon, authenticated;
grant all on public.community_photos, public.community_posts, public.community_comments, public.community_likes, public.community_reports to service_role;

-- Private bucket for community photos; served only through short-lived signed URLs to logged-in members.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community-photos', 'community-photos', false, 1572864, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

commit;
