# Needle — Supabase Setup Guide

This guide walks through creating and configuring a Supabase project for **Needle**, applying the PostgreSQL schema, Row Level Security (RLS) policies, Storage buckets, and seeding the 8 genres, 18 sample artists, and 34 sample albums.

---

## 1. Create a Supabase Project

1. Sign in to [Supabase](https://supabase.com/dashboard) and click **New Project**.
2. Choose your organization, give the project a name (e.g., `needle-music`), set a strong database password, and select your preferred region.
3. Wait for the database and Auth services to finish provisioning.
4. Once ready, open **Project Settings → API** and note:
   - **Project URL** (`SUPABASE_URL` / `VITE_SUPABASE_URL`)
   - **anon / public key** (`SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY`)
   - **service_role key** (`SUPABASE_SERVICE_ROLE_KEY` — server-side only, never expose to the browser)

---

## 2. Run Database & Storage Migrations

Execute the four migration files **in order**:

1. `supabase/migrations/001_initial_schema.sql` — Creates all 18 tables (`profiles`, `artists`, `genres`, `albums`, `album_genres`, `tracks`, `follows`, `wishlist`, `likes`, `carts`, `cart_items`, `orders`, `order_items`, `user_collections`, `collection_items`, `comments`, `listening_history`, `announcements`), indexes, `updated_at` triggers, and the `handle_new_user()` signup trigger on `auth.users`.
2. `supabase/migrations/002_rls_policies.sql` — Grants `anon` / `authenticated` / `service_role` table permissions, enables RLS on all 18 tables, and applies public-read / strict owner-scoped write policies.
3. `supabase/migrations/003_storage_buckets.sql` — Creates `avatars`, `artist-images`, `album-artwork` (5 MB image limit), and `audio-previews` (25 MB audio limit) storage buckets with public read and owner-scoped (`<auth.uid()>/<filename>`) write policies.
4. `supabase/migrations/004_table_grants.sql` — Idempotent `GRANT` and profile-visibility fix (run this if upgrading an existing database that previously ran `001`–`003` and sees `permission denied for table ...`).

### Option A: Supabase Dashboard SQL Editor

1. Open **SQL Editor** in your Supabase Dashboard.
2. Copy the contents of `supabase/migrations/001_initial_schema.sql` and click **Run**.
3. Repeat for `supabase/migrations/002_rls_policies.sql`.
4. Repeat for `supabase/migrations/003_storage_buckets.sql`.
5. Repeat for `supabase/migrations/004_table_grants.sql`.

### Option B: Supabase CLI

```bash
# From the needle/ root directory
supabase link --project-ref <your-project-ref>
supabase db push
```

Or directly via `psql`:

```bash
psql "$DATABASE_URL" -f supabase/migrations/001_initial_schema.sql
psql "$DATABASE_URL" -f supabase/migrations/002_rls_policies.sql
psql "$DATABASE_URL" -f supabase/migrations/003_storage_buckets.sql
psql "$DATABASE_URL" -f supabase/migrations/004_table_grants.sql
```

---

## 3. Seed the Sample Catalogue

All sample artists and albums are flagged with `is_sample = true` so they can be distinguished from user-uploaded content. Both seeding methods below are idempotent and safe to re-run.

### Option A: SQL Seed (Dashboard or `psql`)

Paste the contents of `supabase/seed.sql` into the Supabase **SQL Editor** and click **Run**, or run:

```bash
psql "$DATABASE_URL" -f supabase/seed.sql
```

### Option B: TypeScript Seed Script

From `needle/server/`:

```bash
SUPABASE_URL="https://<your-project-ref>.supabase.co" \
SUPABASE_SERVICE_ROLE_KEY="<your-service-role-key>" \
npx tsx src/scripts/seed.ts
```

> **Note:** If `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` is not set, `seed.ts` prints setup instructions and exits cleanly without modifying anything.

---

## 4. Configure Supabase Auth & Redirect URLs

1. In the Supabase Dashboard, navigate to **Authentication → Providers**:
   - Ensure **Email** provider is enabled.
   - *(Optional)* Enable **Confirm email** for production, or disable it during local development for instant signup testing.
2. Navigate to **Authentication → URL Configuration**:
   - **Site URL**: Set to your frontend URL:
     - Local development: `http://localhost:5173`
     - Production: `https://<your-client-domain>`
   - **Redirect URLs**: Add all allowed callback origins:
     - `http://localhost:5173/**`
     - `http://localhost:5174/**`
     - `https://<your-client-domain>/**`

When a user signs up via Supabase Auth, the `on_auth_user_created` trigger (`public.handle_new_user()`) automatically provisions their `profiles`, `user_collections`, and `carts` rows.

---

## 5. Set Environment Variables

### Server (`needle/server/.env`)

```env
PORT=5001
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173

SUPABASE_URL=https://<your-project-ref>.supabase.co
SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
```

### Client (`needle/client/.env`)

```env
VITE_API_BASE_URL=http://localhost:5001
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
```

> **Security Reminder:** Never commit `.env` files or expose `SUPABASE_SERVICE_ROLE_KEY` in `client/` or any `VITE_*` variable.

---

## 6. Verify Setup

1. **Tables & Seed Data:** In **Table Editor**, confirm `genres` has 8 rows, `artists` has 18 rows (`is_sample = true`), `albums` has 34 rows (`is_sample = true`), and `tracks` has 125 rows.
2. **RLS:** Confirm **RLS enabled** badge is active on all 18 tables under **Authentication → Policies**.
3. **Storage Buckets:** Under **Storage**, verify `avatars`, `artist-images`, `album-artwork`, and `audio-previews` exist and are marked **Public**.
4. **Signup Trigger:** Create a test user under **Authentication → Users** (or sign up in the app) and confirm matching rows appear in `public.profiles`, `public.user_collections`, and `public.carts`.
