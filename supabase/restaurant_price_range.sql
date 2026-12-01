alter table public.restaurants
  add column if not exists price_range_min numeric(10, 2),
  add column if not exists price_range_max numeric(10, 2);

alter table public.restaurants
  drop constraint if exists restaurants_price_range_check;

alter table public.restaurants
  add constraint restaurants_price_range_check check (
    (price_range_min is null and price_range_max is null)
    or (
      price_range_min is not null
      and price_range_max is not null
      and price_range_min > 0
      and price_range_max >= price_range_min
    )
  );

notify pgrst, 'reload schema';
