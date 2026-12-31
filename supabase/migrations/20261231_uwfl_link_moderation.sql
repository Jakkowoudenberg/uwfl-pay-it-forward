-- Atomic moderation of member content, recorded in the existing admin audit log.
begin;
alter table public.community_posts drop constraint if exists community_posts_body_check;
alter table public.community_posts add constraint community_posts_body_check check (char_length(body) between 1 and 8000);
alter table public.community_comments drop constraint if exists community_comments_body_check;
alter table public.community_comments add constraint community_comments_body_check check (char_length(body) between 1 and 4000);

create or replace function public.community_moderate_member(
 p_type text, p_id uuid, p_operation text, p_expected text, p_body text, p_detail jsonb, p_actor jsonb
) returns jsonb language plpgsql set search_path=public as $$
declare
 current_body text;
 is_official boolean;
 post uuid;
 author integer;
begin
 if p_type='post' then
  select body,official,id,participant_number into current_body,is_official,post,author
   from public.community_posts where id=p_id for update;
 elsif p_type='comment' then
  select body,official,post_id,participant_number into current_body,is_official,post,author
   from public.community_comments where id=p_id for update;
 else return jsonb_build_object('error','invalid_fields');
 end if;
 if not found then return jsonb_build_object('error','not_found'); end if;
 if is_official or author<=0 then return jsonb_build_object('error','official_content'); end if;
 if p_operation='strip_links' then
  if current_body is distinct from p_expected then return jsonb_build_object('error','conflict'); end if;
  if p_type='post' then update public.community_posts set body=p_body,updated_at=now() where id=p_id;
  else update public.community_comments set body=p_body,updated_at=now() where id=p_id; end if;
 elsif p_operation='hide' then
  if p_type='post' then update public.community_posts set hidden=true,hidden_at=now() where id=p_id;
  else update public.community_comments set hidden=true,hidden_at=now() where id=p_id; end if;
 else return jsonb_build_object('error','invalid_fields');
 end if;
 insert into public.admin_audit_log(actor_kind,actor_id,actor_label,actor_role,action,target,detail)
 values(p_actor->>'kind',nullif(p_actor->>'id','')::uuid,p_actor->>'label',p_actor->>'role',
   'community:'||case when p_operation='strip_links' then 'strip_links' else 'hide_'||p_type end,
   p_id::text,coalesce(p_detail,'{}'::jsonb)||jsonb_build_object('type',p_type,'post_id',post,'participant_number',author));
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.community_moderate_member(text,uuid,text,text,text,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.community_moderate_member(text,uuid,text,text,text,jsonb,jsonb) to service_role;
create or replace function public.community_edit_member(
 p_type text, p_id uuid, p_member integer, p_expected text, p_body text
) returns jsonb language plpgsql set search_path=public as $$
declare changed integer;
begin
 if p_type='post' then
  update public.community_posts set body=p_body,updated_at=now()
   where id=p_id and participant_number=p_member and not official and not hidden and body=p_expected;
 elsif p_type='comment' then
  update public.community_comments set body=p_body,updated_at=now()
   where id=p_id and participant_number=p_member and not official and not hidden and body=p_expected;
 else return jsonb_build_object('error','invalid_fields');
 end if;
 get diagnostics changed=row_count;
 if changed=0 then return jsonb_build_object('error','conflict'); end if;
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.community_edit_member(text,uuid,integer,text,text) from public,anon,authenticated;
grant execute on function public.community_edit_member(text,uuid,integer,text,text) to service_role;
commit;
notify pgrst,'reload schema';
