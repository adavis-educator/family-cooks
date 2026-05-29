# Davis Family Cooks

Family recipe collection, weekly meal planner, and shopping list generator.

## Stack
- React + Vite
- Tailwind CSS
- Supabase (Postgres + Auth + Storage)

## Setup
1. `npm install`
2. Make sure `.env` has `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set.
3. Run the schema in `supabase-schema.sql` against your Supabase project (SQL Editor).
4. Create the `recipe-photos` Storage bucket (public) with an authenticated-only INSERT/UPDATE/DELETE policy.
5. Create a single shared family user in Supabase Auth (with auto-confirm).

## Run
```
npm run dev
```

## Build
```
npm run build
```

## Adding recipes
Recipes are ingested as JSON in a separate Claude conversation. The JSON schema is documented in the build spec; uploads are validated client-side before saving.
