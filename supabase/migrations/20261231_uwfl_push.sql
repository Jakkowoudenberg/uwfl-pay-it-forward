-- Web Push subscriptions for UWFL Floorum. Additive.
begin;
create table if not exists public.community_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  participant_number integer not null,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists community_push_subscriptions_participant on public.community_push_subscriptions(participant_number);
alter table public.community_push_subscriptions enable row level security;
revoke all on public.community_push_subscriptions from public, anon, authenticated;
grant all on public.community_push_subscriptions to service_role;
commit;
notify pgrst, 'reload schema';
