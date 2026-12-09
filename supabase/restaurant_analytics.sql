create table if not exists public.restaurant_analytics (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  event_type text not null,
  event_target text,
  created_at timestamptz not null default now()
);

alter table public.restaurant_analytics
  add column if not exists event_target text;

alter table public.restaurant_analytics
  drop constraint if exists restaurant_analytics_event_type_check,
  drop constraint if exists restaurant_analytics_event_target_check;

alter table public.restaurant_analytics
  add constraint restaurant_analytics_event_type_check
    check (event_type in (
      'call', 'whatsapp', 'share', 'social', 'language', 'rating', 'location', 'page_view'
    )),
  add constraint restaurant_analytics_event_target_check
    check (event_target is null or event_target in (
      'instagram', 'facebook', 'tiktok', 'ar', 'en', 'summary', 'form'
    ));

create index if not exists restaurant_analytics_restaurant_created_at_idx
  on public.restaurant_analytics (restaurant_id, created_at desc);
create index if not exists restaurant_analytics_type_created_at_idx
  on public.restaurant_analytics (event_type, created_at desc);

alter table public.restaurant_analytics enable row level security;

grant insert on public.restaurant_analytics to anon, authenticated;
revoke select, update, delete on public.restaurant_analytics from anon, authenticated;

drop policy if exists "Public can record restaurant analytics" on public.restaurant_analytics;
create policy "Public can record restaurant analytics"
  on public.restaurant_analytics for insert to anon, authenticated
  with check (true);
