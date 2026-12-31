-- Floorum introductions. Apply before deploying the introduction prompt.
begin;
alter table public.community_posts drop constraint if exists community_posts_kind_check;
alter table public.community_posts add constraint community_posts_kind_check check (kind in ('post','question','intro'));
alter table public.community_accounts add column if not exists intro_dismissed_at timestamptz;
commit;
notify pgrst, 'reload schema';
