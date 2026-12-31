-- UWFL Community password login. Additive: existing registrations are not modified.
-- Only the server-side community function can access these tables and functions.
begin;

create table if not exists public.community_accounts (
  participant_number integer primary key,
  registration_id bigint not null unique references public.registrations(id) on delete cascade,
  password_hash text,
  session_version uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now()
);

create table if not exists public.community_activation_tokens (
  token_hash text primary key,
  participant_number integer not null references public.community_accounts(participant_number) on delete cascade,
  registration_id bigint not null,
  email text not null,
  purpose text not null check (purpose in ('activation','reset')),
  session_version uuid not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  dispatch_hash text unique,
  dispatch_expires_at timestamptz,
  dispatch_payload text
);
create index if not exists community_activation_tokens_participant on public.community_activation_tokens(participant_number);

create table if not exists public.community_auth_attempts (
  id bigint generated always as identity primary key,
  bucket text not null,
  participant_number integer,
  created_at timestamptz not null default now()
);
create index if not exists community_auth_attempts_bucket on public.community_auth_attempts(bucket,created_at);
create index if not exists community_auth_attempts_created on public.community_auth_attempts(created_at);

create or replace function public.community_auth_limit(p_bucket text,p_max integer,p_seconds integer,p_participant integer default null)
returns boolean language plpgsql set search_path=public as $$
declare n integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('community_auth_limit:'||p_bucket,0));
  delete from public.community_auth_attempts where bucket=p_bucket and created_at < now()-interval '2 hours';
  select count(*) into n from public.community_auth_attempts
    where bucket=p_bucket and created_at > now()-make_interval(secs=>p_seconds);
  if n >= p_max then return false; end if;
  insert into public.community_auth_attempts(bucket,participant_number) values(p_bucket,p_participant);
  return true;
end $$;

create or replace function public.community_auth_lookup(p_number integer)
returns table(registration_id bigint,participant_number integer,name text,email text,status text,password_hash text,session_version uuid)
language sql stable set search_path=public as $$
  select r.id,r.participant_number,r.name,r.email,r.status,a.password_hash,a.session_version
  from public.registrations r
  left join public.community_accounts a on a.registration_id=r.id and a.participant_number=r.participant_number
  where r.participant_number=p_number
  limit 1
$$;

create or replace function public.community_issue_activation(
 p_number integer,p_registration bigint,p_email text,p_token_hash text,p_dispatch_hash text,p_payload text)
returns jsonb language plpgsql set search_path=public as $$
declare r public.registrations%rowtype; a public.community_accounts%rowtype; kind text;
begin
  select * into r from public.registrations where id=p_registration for update;
  if not found or r.status is distinct from 'approved' or r.participant_number is distinct from p_number
     or coalesce(lower(trim(r.email)),'')='' or lower(trim(r.email))<>p_email then
    return null;
  end if;
  insert into public.community_accounts(participant_number,registration_id) values(p_number,p_registration)
    on conflict(participant_number) do nothing;
  select * into a from public.community_accounts where participant_number=p_number for update;
  if a.registration_id is distinct from p_registration then raise exception 'account_conflict'; end if;
  kind:=case when a.password_hash is null then 'activation' else 'reset' end;
  delete from public.community_activation_tokens where participant_number=p_number and expires_at < now()-interval '2 days';
  insert into public.community_activation_tokens(token_hash,participant_number,registration_id,email,purpose,session_version,expires_at,dispatch_hash,dispatch_expires_at,dispatch_payload)
  values(p_token_hash,p_number,p_registration,p_email,kind,a.session_version,now()+interval '24 hours',p_dispatch_hash,now()+interval '5 minutes',p_payload);
  return jsonb_build_object('purpose',kind);
end $$;

create or replace function public.community_check_activation(p_token_hash text)
returns jsonb language sql stable set search_path=public as $$
 select jsonb_build_object('purpose',t.purpose,'participant_number',t.participant_number)
 from public.community_activation_tokens t
 join public.community_accounts a on a.participant_number=t.participant_number and a.registration_id=t.registration_id
 join public.registrations r on r.id=t.registration_id and r.participant_number=t.participant_number
 where t.token_hash=p_token_hash and t.used_at is null and t.expires_at>now()
   and r.status='approved' and lower(trim(r.email))=t.email and a.session_version=t.session_version
$$;

create or replace function public.community_set_password(p_token_hash text,p_password_hash text)
returns jsonb language plpgsql set search_path=public as $$
declare t public.community_activation_tokens%rowtype; r public.registrations%rowtype; a public.community_accounts%rowtype; v uuid;
begin
 select * into t from public.community_activation_tokens where token_hash=p_token_hash;
 if not found then return null; end if;
 select * into r from public.registrations where id=t.registration_id for update;
 if not found then return null; end if;
 select * into a from public.community_accounts where participant_number=t.participant_number for update;
 select * into t from public.community_activation_tokens where token_hash=p_token_hash for update;
 if not found or a.participant_number is null or t.used_at is not null or t.expires_at<=now()
   or r.status is distinct from 'approved' or r.participant_number is distinct from t.participant_number
   or a.registration_id is distinct from r.id or a.session_version is distinct from t.session_version
   or coalesce(lower(trim(r.email)),'')<>t.email then return null; end if;
 v:=gen_random_uuid();
 update public.community_accounts set password_hash=p_password_hash,session_version=v,updated_at=now()
   where participant_number=t.participant_number;
 update public.community_activation_tokens set used_at=coalesce(used_at,now()),dispatch_hash=null,dispatch_payload=null
   where participant_number=t.participant_number;
 return jsonb_build_object('participant_number',r.participant_number,'name',r.name,'email',lower(trim(r.email)),'session_version',v);
end $$;

create or replace function public.community_admin_reset_password(p_number integer)
returns jsonb language plpgsql set search_path=public as $$
declare r public.registrations%rowtype; a public.community_accounts%rowtype;
begin
 select * into r from public.registrations where participant_number=p_number for update;
 if not found then return null; end if;
 insert into public.community_accounts(participant_number,registration_id) values(p_number,r.id)
   on conflict(participant_number) do nothing;
 update public.community_accounts set password_hash=null,session_version=gen_random_uuid(),updated_at=now()
   where participant_number=p_number and registration_id=r.id returning * into a;
 if not found then raise exception 'account_conflict'; end if;
 update public.community_activation_tokens set used_at=coalesce(used_at,now()),dispatch_hash=null,dispatch_payload=null
   where participant_number=p_number;
 return jsonb_build_object('ok',true);
end $$;

create or replace function public.community_claim_mail(p_dispatch_hash text)
returns jsonb language plpgsql set search_path=public as $$
declare t public.community_activation_tokens%rowtype;
begin
 select * into t from public.community_activation_tokens where dispatch_hash=p_dispatch_hash for update;
 if not found then return null; end if;
 update public.community_activation_tokens set dispatch_hash=null,dispatch_payload=null where token_hash=t.token_hash;
 if t.dispatch_expires_at<=now() or public.community_check_activation(t.token_hash) is null then return null; end if;
 return jsonb_build_object('email',t.email,'purpose',t.purpose,'participant_number',t.participant_number,
   'registration_id',t.registration_id,'payload',t.dispatch_payload);
end $$;

create or replace function public.community_registration_auth_changed()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if lower(coalesce(trim(old.email),'')) is distinct from lower(coalesce(trim(new.email),''))
    or old.status is distinct from new.status
    or old.participant_number is distinct from new.participant_number then
   update public.community_accounts set session_version=gen_random_uuid(),updated_at=now() where registration_id=old.id;
   update public.community_activation_tokens set used_at=coalesce(used_at,now()),dispatch_hash=null,dispatch_payload=null
     where registration_id=old.id;
 end if;
 return new;
end $$;

drop trigger if exists community_registration_auth_changed on public.registrations;
create trigger community_registration_auth_changed
 after update of email,status,participant_number on public.registrations
 for each row execute function public.community_registration_auth_changed();

alter table public.community_accounts enable row level security;
alter table public.community_activation_tokens enable row level security;
alter table public.community_auth_attempts enable row level security;
revoke all on public.community_accounts,public.community_activation_tokens,public.community_auth_attempts from public,anon,authenticated;
grant all on public.community_accounts,public.community_activation_tokens,public.community_auth_attempts to service_role;
revoke all on sequence public.community_auth_attempts_id_seq from public,anon,authenticated;
grant usage,select on sequence public.community_auth_attempts_id_seq to service_role;

do $$
declare f regprocedure;
begin
 for f in
   select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.proname in (
    'community_auth_limit','community_auth_lookup','community_issue_activation','community_check_activation',
    'community_set_password','community_admin_reset_password','community_claim_mail','community_registration_auth_changed')
 loop
   execute format('revoke all on function %s from public,anon,authenticated',f);
   execute format('grant execute on function %s to service_role',f);
 end loop;
end $$;

notify pgrst,'reload schema';
commit;
