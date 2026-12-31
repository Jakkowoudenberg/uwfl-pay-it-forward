-- Official UWFL Floorum posts. Apply before deploying official posting.
begin;
alter table public.community_posts
 add column if not exists official boolean not null default false,
 add column if not exists pinned boolean not null default false,
 add column if not exists updated_at timestamptz;
alter table public.community_posts drop constraint if exists community_posts_official_check;
alter table public.community_posts add constraint community_posts_official_check
 check ((official and participant_number=0) or (not official and not pinned));
create index if not exists community_posts_pinned_feed on public.community_posts(hidden,pinned desc,created_at desc);

create or replace function public.community_save_official(p_id uuid,p_body text,p_photos uuid[],p_pinned boolean)
returns jsonb language plpgsql set search_path=public as $$
declare old_post public.community_posts%rowtype; saved_id uuid;
begin
 perform pg_advisory_xact_lock(hashtext('uwfl-community-official-posts'));
 if p_id is not null then
   select * into old_post from public.community_posts where id=p_id and official for update;
   if not found then return jsonb_build_object('error','not_found'); end if;
 end if;
 if coalesce(cardinality(p_photos),0)>4 then return jsonb_build_object('error','too_many_photos'); end if;
 if (select count(distinct v) from unnest(coalesce(p_photos,'{}'::uuid[])) v) <> coalesce(cardinality(p_photos),0)
 then return jsonb_build_object('error','invalid_photo'); end if;
 perform 1 from public.community_photos where id=any(coalesce(p_photos,'{}'::uuid[])) for update;
 if (select count(*) from public.community_photos where id=any(coalesce(p_photos,'{}'::uuid[]))
     and participant_number=0 and (post_id is null or post_id=p_id)) <> coalesce(cardinality(p_photos),0)
 then return jsonb_build_object('error','invalid_photo'); end if;
 if p_pinned and (select count(*) from public.community_posts where pinned and id is distinct from p_id)>=3
 then return jsonb_build_object('error','pin_limit'); end if;

 if p_id is null then
   insert into public.community_posts(participant_number,author_name,kind,body,photo_ids,official,pinned)
   values(0,'United Wood Floor Layers','post',p_body,coalesce(p_photos,'{}'::uuid[]),true,p_pinned)
   returning id into saved_id;
 else
   update public.community_posts set body=p_body,photo_ids=coalesce(p_photos,'{}'::uuid[]),pinned=p_pinned,updated_at=now()
   where id=p_id and official returning id into saved_id;
 end if;
 update public.community_photos set post_id=saved_id where id=any(coalesce(p_photos,'{}'::uuid[]));
 return jsonb_build_object('ok',true,'id',saved_id,'removed',
   coalesce((select jsonb_agg(v) from unnest(coalesce(old_post.photo_ids,'{}'::uuid[])) v
     where not (v=any(coalesce(p_photos,'{}'::uuid[])))),'[]'::jsonb));
end $$;

create or replace function public.community_pin_official(p_id uuid,p_pinned boolean)
returns jsonb language plpgsql set search_path=public as $$
begin
 perform pg_advisory_xact_lock(hashtext('uwfl-community-official-posts'));
 perform 1 from public.community_posts where id=p_id and official for update;
 if not found then return jsonb_build_object('error','not_found'); end if;
 if p_pinned and (select count(*) from public.community_posts where pinned and id<>p_id)>=3
 then return jsonb_build_object('error','pin_limit'); end if;
 update public.community_posts set pinned=p_pinned where id=p_id and official;
 return jsonb_build_object('ok',true,'id',p_id);
end $$;
revoke all on function public.community_save_official(uuid,text,uuid[],boolean) from public,anon,authenticated;
revoke all on function public.community_pin_official(uuid,boolean) from public,anon,authenticated;
grant execute on function public.community_save_official(uuid,text,uuid[],boolean) to service_role;
grant execute on function public.community_pin_official(uuid,boolean) to service_role;
commit;
notify pgrst,'reload schema';
