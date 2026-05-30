-- Migration 002: pantry_items
-- Standalone items for breakfast/snacks that don't tie to recipes.
-- Run in Supabase SQL Editor.

create table pantry_items (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  category text not null check (category in ('produce','protein','dry_goods','dairy','staple')),
  default_quantity numeric,
  default_unit text,
  sort_order int default 0,
  created_at timestamptz default now()
);

create index pantry_items_category_sort_idx on pantry_items(category, sort_order, name);

alter table pantry_items enable row level security;

create policy "auth all" on pantry_items
  for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
