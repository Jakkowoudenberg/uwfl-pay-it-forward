-- Role-based UWFL admin helpers. Additive; existing records are not changed.
begin;

create table if not exists public.admin_accounts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  role text not null check (role in ('owner','helper')),
  password_hash text,
  status text not null default 'invited' check (status in ('invited','active','disabled')),
  session_version uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint admin_accounts_email_lower check (email = lower(email))
);

create table if not exists public.admin_setup_tokens (
  token_hash text primary key,
  account_id uuid not null references public.admin_accounts(id) on delete cascade,
  purpose text not null check (purpose in ('setup','reset')),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists admin_setup_tokens_account on public.admin_setup_tokens(account_id);

create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  actor_kind text not null,
  actor_id uuid,
  actor_label text not null,
  actor_role text not null,
  action text not null,
  target text,
  detail jsonb not null default '{}'::jsonb
);
create index if not exists admin_audit_log_created on public.admin_audit_log(created_at desc);

alter table public.admin_accounts enable row level security;
alter table public.admin_setup_tokens enable row level security;
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_accounts, public.admin_setup_tokens, public.admin_audit_log from public, anon, authenticated;
grant all on public.admin_accounts, public.admin_setup_tokens, public.admin_audit_log to service_role;
grant usage, select on sequence public.admin_audit_log_id_seq to service_role;

commit;
notify pgrst, 'reload schema';
