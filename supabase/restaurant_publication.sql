alter table public.restaurants
  add column if not exists is_published boolean not null default false;
alter table public.restaurants
  alter column is_published set default false;
