-- Migration 003: add frozen, bakery, beverages, snacks categories.
-- Run in Supabase SQL Editor.
--
-- Postgres auto-names inline check constraints as <table>_<column>_check.
-- If your dashboard shows a different name, replace it below.

alter table ingredients drop constraint ingredients_category_check;
alter table ingredients add constraint ingredients_category_check
  check (category in ('produce','protein','dry_goods','dairy','staple','frozen','bakery','beverages','snacks'));

alter table pantry_items drop constraint pantry_items_category_check;
alter table pantry_items add constraint pantry_items_category_check
  check (category in ('produce','protein','dry_goods','dairy','staple','frozen','bakery','beverages','snacks'));
