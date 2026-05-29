-- Davis Family Cooks — Supabase schema
-- Run this in the Supabase SQL Editor after creating the project.

create extension if not exists "uuid-ossp";

-- =========================
-- Tables
-- =========================

create table recipes (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  source text,
  servings int,
  total_time_minutes int,
  tags text[] default '{}',
  steps jsonb default '[]'::jsonb,
  notes text,
  photo_url text,
  last_cooked date,
  created_at timestamptz default now()
);

create table ingredients (
  id uuid primary key default uuid_generate_v4(),
  recipe_id uuid not null references recipes(id) on delete cascade,
  name text not null,
  quantity numeric,
  unit text,
  category text not null check (category in ('produce','protein','dry_goods','dairy','staple')),
  display_text text not null
);

create index ingredients_recipe_id_idx on ingredients(recipe_id);

create table meal_plans (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  created_at timestamptz default now(),
  is_active boolean default false
);

-- Only one active plan at a time
create unique index meal_plans_one_active on meal_plans(is_active) where is_active = true;

create table meal_plan_recipes (
  meal_plan_id uuid not null references meal_plans(id) on delete cascade,
  recipe_id uuid not null references recipes(id) on delete cascade,
  cooked boolean default false,
  cooked_date date,
  primary key (meal_plan_id, recipe_id)
);

-- =========================
-- Row-Level Security
-- Single shared family account: authenticated users get full access.
-- =========================

alter table recipes enable row level security;
alter table ingredients enable row level security;
alter table meal_plans enable row level security;
alter table meal_plan_recipes enable row level security;

create policy "auth all" on recipes
  for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "auth all" on ingredients
  for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "auth all" on meal_plans
  for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "auth all" on meal_plan_recipes
  for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- =========================
-- Trigger: when a meal_plan_recipes row is marked cooked,
-- update recipes.last_cooked to cooked_date.
-- =========================

create or replace function update_recipe_last_cooked()
returns trigger as $$
begin
  if new.cooked = true and (old.cooked is distinct from true) then
    new.cooked_date := coalesce(new.cooked_date, current_date);
    update recipes set last_cooked = new.cooked_date where id = new.recipe_id;
  end if;
  return new;
end;
$$ language plpgsql;

create trigger meal_plan_recipes_cooked
before update on meal_plan_recipes
for each row execute function update_recipe_last_cooked();
