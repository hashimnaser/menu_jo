alter table public.restaurants
  add column if not exists restaurant_categories text[] not null default '{}',
  add column if not exists restaurant_categories_en text[] not null default '{}';

grant select on public.restaurants to anon, authenticated;

notify pgrst, 'reload schema';
