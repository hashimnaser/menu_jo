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
