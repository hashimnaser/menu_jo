alter table public.restaurants
  add column if not exists updated_at timestamptz not null default now();

create or replace function public.set_restaurant_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists restaurants_set_updated_at on public.restaurants;
create trigger restaurants_set_updated_at
before update on public.restaurants
for each row execute function public.set_restaurant_updated_at();
