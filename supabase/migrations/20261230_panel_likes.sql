-- Anonymous likes (heart) on approved artworks in the public gallery.
-- One like per device per artwork. Only a salted hash of the random device id is
-- stored; no IP addresses. All access goes through the Netlify function
-- panel-likes with the service key; anon/authenticated have no access.
begin;
create table if not exists public.panel_likes (
  id bigint generated always as identity primary key,
  panel_id bigint not null references public.panels(id) on delete cascade,
  device_hash text not null check (device_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  unique (panel_id, device_hash)
);
create index if not exists panel_likes_panel on public.panel_likes(panel_id);
alter table public.panel_likes enable row level security;
revoke all on public.panel_likes from public, anon, authenticated;
grant all on public.panel_likes to service_role;
commit;
