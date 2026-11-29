# Needle — Independent Sounds. Editorial Depth.

> **"Drop the needle on independent sound."**  
> An independent music marketplace and digital crate-digging platform inspired by Bandcamp, built with dark editorial aesthetics, Supabase Auth & PostgreSQL persistence, artist publishing tools, ElevenLabs voice narration, Render Workflows, and optional mood-based discovery.

[![License: MIT](https://img.shields.io/badge/License-MIT-orange.svg)](https://opensource.org/licenses/MIT)
[![Theme](https://img.shields.io/badge/Theme-Dark%20Editorial-111111.svg)]()

---

## 1. Product Overview

### What is Needle?
Needle is a modern independent music marketplace inspired by **Bandcamp**, designed for listeners who value complete albums, liner notes, and direct artist support—paired with tools for independent artists to publish releases, upload audio and artwork, and engage fans.

Key capabilities include:
- **Editorial Dark Visual Identity**: Rich onyx canvas (`#111111`), tactile card surfaces (`#1C1C1C` / `#181818`), warm vinyl orange accents (`#F28C45`), and warm cream editorial typography (`#F5F1EA`).
- **Supabase Auth & User Profiles**: Email/password signup, login, password reset, and automatic provisioning of listener and artist-capable profiles.
- **18-Table PostgreSQL Schema with Mandatory RLS**: Full relational persistence in Supabase with Row Level Security enforced on every table, plus 4 public-read, owner-scoped Supabase Storage buckets.
- **Complete Marketplace & Listener Features**:
  - **Discover Homepage & Search**: Editorial Hero spotlight, curated release grid, search, and genre/mood filtering.
  - **Genre Pages**: Dedicated browse views across 8 genres (`Ambient`, `Indie Rock`, `Electronic`, `Jazz`, `Lo-fi`, `Alternative`, `Folk`, `Experimental`).
  - **Album Pages**: Full tracklists, liner notes, artist bio, format pricing (Digital, Cassette, Vinyl), likes, reviews/comments, and wishlist toggles.
  - **Persistent Audio Player & Queue**: Uninterrupted bottom player bar with play/pause, scrubbing, queue management, volume control, and Web Audio synth fallback.
  - **Wishlist, Cart, Simulated Checkout & Orders**: Save releases for later, add multiple formats with "Name Your Price" support to cart, complete simulated checkout (`Demo Purchase — No real payment processed`), inspect order history, and access owned releases in **My Collection**.
  - **Social Features**: Follow artists, like albums, post reviews/comments, track listening history, and read artist announcements.
- **Artist Profiles & Artist Dashboard**: Activate an artist profile, create/edit/delete albums and tracks, reorder tracklists, upload artwork and audio previews to Supabase Storage, post announcements, and view analytics.
- **Optional Mood-Based Discovery**: Pair a mood (`Dreamy`, `Energetic`, `Calm`, `Melancholic`, `Focused`, `Atmospheric`) with an optional genre filter for ranked recommendations with repeat avoidance.
- **Needle Voice (ElevenLabs)** & **Render Workflows**: Optional spoken editorial commentary with SHA-256 caching + WAV fallback, and a multi-stage discovery pipeline (`workflow/`).

---

## 2. Database, Storage & Seed Catalogue

Needle uses Supabase PostgreSQL and Supabase Storage (`supabase/migrations/`):
- **18 Tables with Mandatory RLS** (`001_initial_schema.sql`, `002_rls_policies.sql`):
  - `profiles`, `artists`, `genres`, `albums`, `album_genres`, `tracks`
  - `follows`, `wishlist`, `likes`, `comments`, `listening_history`, `announcements`
  - `carts`, `cart_items`, `orders`, `order_items`, `user_collections`, `collection_items`
- **4 Supabase Storage Buckets** (`003_storage_buckets.sql`):
  - `avatars`, `artist-images`, `album-artwork` (5 MB image limit), and `audio-previews` (25 MB audio limit) with public read and owner-scoped (`<auth.uid()>/<filename>`) write policies.
- **Sample Catalogue (`is_sample = true`)**:
  - **8 genres**, **18 sample artists**, **34 sample albums**, and **125 tracks**.
  - Seeded idempotently via either SQL (`supabase/seed.sql`) or TypeScript (`server/src/scripts/seed.ts`).

See [Supabase Setup Guide](docs/SUPABASE_SETUP.md) for step-by-step project provisioning, migrations, Auth redirect URLs, and seeding instructions.

---

## 3. Optional Discovery, Voice & Workflows Subsystems

### Mood-Based Discovery (`POST /api/discover`)
An optional discovery drawer lets listeners pick from 6 moods (`Dreamy`, `Energetic`, `Calm`, `Melancholic`, `Focused`, `Atmospheric`) and an optional genre. The engine scores candidate releases across mood resonance, genre affinity, and uniqueness while excluding previously shown IDs (`excludedAlbumIds`) to prevent repeats.

### ElevenLabs Voice Narration ("Needle Voice")
`POST /api/voice/narrate` generates editorial narration using ElevenLabs (default voice: `21m00Tcm4TlvDq8ikWAM`):
1. **SHA-256 Audio Caching**: Narration buffers are hashed by `voiceId + text` and cached in memory and on disk (`server/.cache/audio/`) so repeated requests use zero extra API credits.
2. **Graceful Fallback Mode**: If `ELEVENLABS_API_KEY` is omitted, invalid, or rate-limited, the API returns `isSimulated: true` with the full narration transcript and a synthesized WAV audio buffer.
3. **Server-Side Key Isolation**: `ELEVENLABS_API_KEY` never leaves the Express backend.

### Render Workflows Pipeline (`workflow/`)
Needle also includes a multi-stage discovery workflow (`workflow/src/discoveryWorkflow.ts`) using `@renderinc/sdk/workflows`, runnable in-process via `POST /api/workflow/discover`, via CLI (`npm run cli:workflow`), or as a Render Background Worker (`needle-workflow-worker`).

---

## 4. Local Setup Instructions & Quickstart

### Prerequisites
- Node.js `v18+` and npm `v9+`
- A Supabase project (see [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md))

### 1. Install Dependencies
```bash
git clone https://github.com/your-org/needle.git
cd needle

npm --prefix server install
npm --prefix client install
npm --prefix workflow install
```

### 2. Configure Environment Variables
Copy the provided templates and fill in your Supabase keys (and optional ElevenLabs key):

```bash
cp .env.example .env
cp server/.env.example server/.env
cp client/.env.example client/.env
```

- **Server (`server/.env`)**: `PORT`, `NODE_ENV`, `CLIENT_ORIGIN`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, plus optional `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, and `RENDER_WORKFLOW_TIMEOUT_MS`.
- **Client (`client/.env`)**: Public variables only — `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Never place `SUPABASE_SERVICE_ROLE_KEY` or `ELEVENLABS_API_KEY` in `client/.env`.

### 3. Apply Supabase Migrations & Seed Data
Follow [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md) to run `001_initial_schema.sql`, `002_rls_policies.sql`, `003_storage_buckets.sql`, and `004_table_grants.sql`, then seed the 8 genres, 18 artists, 34 albums, and 125 tracks:

```bash
# Option A: Run supabase/seed.sql in Supabase SQL Editor or psql
# Option B: Run the idempotent TypeScript seeder from server/
cd server
npx tsx src/scripts/seed.ts
```

### 4. Run Locally
In separate terminal tabs:

```bash
# Terminal 1: Express API Server (port 5001)
npm run dev:server

# Terminal 2: Vite React Client (port 5173)
npm run dev:client

# Terminal 3 (Optional): Render Workflow CLI
npm run cli:workflow
```

Open `http://localhost:5173/` in your browser.

---

## 5. API Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health & uptime status |
| `GET` | `/api/auth/status`, `/api/auth/me` | Auth configuration status & authenticated user |
| `GET` / `PUT` | `/api/profiles/me`, `/api/profiles/:username` | Listener/artist profile management & public profiles |
| `POST` | `/api/profiles/activate-artist` | Activate creator profile for current user |
| `GET` | `/api/genres`, `/api/genres/:slug` | Genre directory & genre-filtered releases |
| `GET` | `/api/albums`, `/api/albums/:id` | Filterable album catalogue (`?q=&genre=&mood=`) & details |
| `GET` | `/api/artists`, `/api/artists/:id` | Artist directory & discography |
| `GET` / `POST` / `DELETE` | `/api/wishlist` | Saved listener wishlist |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/cart` | Shopping cart item management |
| `GET` / `POST` | `/api/orders`, `/api/orders/checkout` | Order history & simulated checkout |
| `GET` / `POST` | `/api/collection` | Owned digital/physical collection |
| `POST` / `GET` / `DELETE` | `/api/social/*` | Follows, likes, comments/reviews, and listening history |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/dashboard/*` | Artist dashboard analytics, album/track CRUD, announcements |
| `POST` | `/api/uploads/image`, `/api/uploads/audio` | Authenticated uploads to Supabase Storage |
| `POST` | `/api/discover` | Optional deterministic mood discovery |
| `POST` | `/api/voice/narrate` | ElevenLabs voice narration proxy with cache & fallback |
| `POST` | `/api/workflow/discover` | Render Workflows multi-stage discovery |

---

## 6. Render Deployment

Needle includes a `render.yaml` Blueprint defining `needle-web` (Node.js API + built Vite SPA) and `needle-workflow-worker` (Render Workflows background worker).

See [Render Deployment Guide](docs/RENDER_DEPLOYMENT.md) for full Blueprint instructions and resource notes. Summary:
1. Push your repository to GitHub.
2. In the [Render Dashboard](https://dashboard.render.com), choose **New + -> Blueprint** and select `render.yaml`.
3. Configure environment variables (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and optionally `ELEVENLABS_API_KEY` / `RENDER_API_KEY`).
4. Deploy.

---

## 7. Disclosures & Architecture References

- **Simulated Purchases**: All checkout and order flows are simulated (`"Demo Purchase — No real payment processed"`). No payment processor credentials or real financial transactions are involved.
- **Audio & Voice**: Sample audio streams use open-licensed Creative Commons recordings, artist-uploaded previews, or Web Audio synthesis. ElevenLabs narration gracefully falls back to synthesized WAV + transcript when no API key is set.
- **Original Branding**: Needle uses original dark editorial visual assets and design tokens without third-party trademarks.

Further documentation:
- [System Architecture Specification](docs/ARCHITECTURE.md)
- [Supabase Setup Guide](docs/SUPABASE_SETUP.md)
- [Render Deployment Guide](docs/RENDER_DEPLOYMENT.md)
- [QA & Security Verification Report](docs/QA_VERIFICATION_REPORT.md)
- [Design System](client/src/design/DESIGN_SYSTEM.md)
- [Component Specs](client/src/design/component-specs.md)

---

*Needle © 2026. Built for independent music.*
