-- Official UWFL Floorum comments. Apply before deploying official comments.
begin;
alter table public.community_comments
 add column if not exists official boolean not null default false,
 add column if not exists updated_at timestamptz;
alter table public.community_comments drop constraint if exists community_comments_official_check;
alter table public.community_comments add constraint community_comments_official_check
 check (
   (official and participant_number=0 and author_name='United Wood Floor Layers')
   or (not official and participant_number>0)
 );
commit;
notify pgrst,'reload schema';
