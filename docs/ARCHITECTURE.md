# Needle — System Architecture & Technical Specification

> **Needle: Independent Sounds. Editorial Depth.**  
> *An independent music marketplace and digital crate-digging platform featuring Supabase Auth & PostgreSQL persistence, artist publishing tools, ElevenLabs voice narration, Render Workflows, and optional mood-based discovery.*

---

## 1. Executive Summary & System Overview

**Needle** is an editorial-first independent music marketplace inspired by Bandcamp, built for artists and discerning listeners. Listeners can explore full albums, stream tracks via a persistent player and queue, save releases to wishlists, follow and review artists, and build a permanent digital collection through simulated checkout. Artists can activate creator profiles, upload cover art and audio previews to Supabase Storage, manage albums and tracks, post announcements, and inspect analytics from a dedicated Artist Dashboard. Needle also includes an optional **Mood-Based Discovery** tool augmented by **ElevenLabs voice narration** ("Needle Voice") and an asynchronous **Render Workflows** discovery pipeline.

### Architectural Philosophy
1. **Editorial Visual Identity**: Dark editorial aesthetic (`#111111` onyx background, `#1C1C1C` / `#181818` surfaces, `#F28C45` warm vinyl orange accent, `#F5F1EA` warm cream typography) designed to showcase album artwork and liner notes.
2. **Defense-in-Depth Persistence**: 18-table PostgreSQL schema in Supabase with mandatory Row Level Security (RLS) on every table and owner-scoped Supabase Storage buckets.
3. **Resilient Fallback Operation**: Supports full Supabase-backed persistence in production while providing safe in-memory / local fallback behaviour when external credentials are not configured.
4. **Credit-Conscious Voice Architecture**: SHA-256 hashed audio caching layer for ElevenLabs voice narration, preventing redundant API calls and falling back gracefully to synthesized audio + synchronized transcripts.
5. **Reproducible Infrastructure**: Fullstack service setup declared via `render.yaml` for Render deployment.

---

## 2. High-Level System Topology

```mermaid
graph TD
    subgraph Client["Frontend Client (React + Vite + TypeScript)"]
        UI["Pages & UI Layer (Tailwind CSS)"]
        AuthClient["Supabase Auth Client"]
        AudioCtx["Persistent Audio Player & Queue"]
        DiscoveryUI["Optional Mood Discovery & Voice Player"]
    end

    subgraph Server["Backend API (Node.js + Express + TypeScript)"]
        Router["Express REST Router (/api)"]
        AuthMW["JWT Auth Middleware (requireAuth / optionalAuth)"]
        UploadSvc["Multer + Storage Upload Service"]
        DiscEngine["Mood Discovery Engine"]
        VoiceService["ElevenLabs Narration Service"]
        AudioCache["SHA-256 Disk & Memory Cache"]
    end

    subgraph Supabase["Supabase Platform"]
        SupaAuth["Supabase Auth (Email/Password, Reset)"]
        Postgres["PostgreSQL (18 Tables + RLS Policies)"]
        Storage["Supabase Storage (4 Public Buckets)"]
    end

    subgraph Workflow["Render Workflows Discovery Pipeline"]
        Pipeline["Multi-Stage Discovery Runner"]
        Stage1["1. Input Validation"]
        Stage2["2. Exclusion Gate"]
        Stage3["3. Multi-Factor Scoring"]
        Stage4["4. Editorial Narrative"]
        Stage5["5. Response Packaging"]
    end

    subgraph External["External Cloud Services"]
        ElevenLabsAPI["ElevenLabs TTS API (Voice: Rachel)"]
        RenderPlatform["Render Cloud Platform"]
    end

    %% Client connections
    UI -->|REST + Bearer JWT| Router
    UI -->|Auth Session| AuthClient
    AuthClient -->|Sign up / Login / Reset| SupaAuth
    AudioCtx -->|Audio Stream| UI
    DiscoveryUI -->|POST /api/discover| Router
    DiscoveryUI -->|POST /api/voice/narrate| Router
    DiscoveryUI -->|POST /api/workflow/discover| Router

    %% Server internal & Supabase
    Router --> AuthMW
    AuthMW -->|Verify Token| SupaAuth
    Router --> Postgres
    Router --> UploadSvc --> Storage
    Router --> DiscEngine
    Router --> VoiceService
    VoiceService --> AudioCache
    VoiceService -->|Authorized TTS Request| ElevenLabsAPI

    %% Server to Workflow
    Router -->|Trigger Execution| Pipeline
    Pipeline --> Stage1 --> Stage2 --> Stage3 --> Stage4 --> Stage5
    Stage5 --> Router

    %% Infrastructure
    RenderPlatform -.->|Orchestrates| Server
    RenderPlatform -.->|Deploys| Client
```

---

## 3. Core Marketplace & Database Architecture

### 18-Table PostgreSQL Schema (`supabase/migrations/001_initial_schema.sql`)
Row Level Security (RLS) is enabled across all 18 tables in `supabase/migrations/002_rls_policies.sql` with public-read access where appropriate and strict `auth.uid()` owner-scoped write policies:

| Domain | Tables | Purpose |
| :--- | :--- | :--- |
| **Identity & Creators** | `profiles`, `artists` | Listener/artist user profiles (auto-provisioned on signup via `handle_new_user()`) and artist pages |
| **Catalogue** | `genres`, `albums`, `album_genres`, `tracks` | 8 genres, album releases (digital/vinyl/cassette pricing), secondary genre mapping, and ordered tracks |
| **Social & Activity** | `follows`, `wishlist`, `likes`, `comments`, `listening_history`, `announcements` | Artist follows, saved wishlists, album likes, listener reviews/comments, play history, and artist posts |
| **Commerce & Ownership** | `carts`, `cart_items`, `orders`, `order_items`, `user_collections`, `collection_items` | Persistent shopping cart, simulated checkout orders, and owned digital/physical release collections |

### Supabase Storage Buckets (`supabase/migrations/003_storage_buckets.sql`)
Four public-read buckets enforce owner-scoped write paths (`<auth.uid()>/<filename>`):
- `avatars` (5 MB image limit)
- `artist-images` (5 MB image limit)
- `album-artwork` (5 MB image limit)
- `audio-previews` (25 MB audio limit)

### Seeded Sample Catalogue
- **8 Genres**: `Ambient`, `Indie Rock`, `Electronic`, `Jazz`, `Lo-fi`, `Alternative`, `Folk`, `Experimental`.
- **Sample Data (`is_sample = true`)**: 18 sample artists, 34 sample albums, and 125 tracks seeded idempotently via `supabase/seed.sql` or `server/src/scripts/seed.ts`.

---

## 4. Core User Journeys

```mermaid
sequenceDiagram
    autonumber
    actor Listener as Listener / Artist
    participant Client as Web App (React)
    participant SupaAuth as Supabase Auth
    participant API as Express API (/api)
    participant DB as Supabase PostgreSQL

    Note over Listener,DB: 1. Discover & Browse
    Listener->>Client: Browse Discover Hero, Search, & Genre Pages
    Client->>API: GET /api/albums & GET /api/genres
    API->>DB: Query published albums & genres
    DB-->>API: Catalogue rows
    API-->>Client: 200 OK (Albums, Artists, Genres)

    Note over Listener,DB: 2. Authenticate & Explore
    Listener->>Client: Sign up / Log in
    Client->>SupaAuth: Email + Password Auth
    SupaAuth-->>Client: Session JWT
    Listener->>Client: Open Album Page & Play Track
    Client->>API: POST /api/social/history

    Note over Listener,DB: 3. Social & Wishlist
    Listener->>Client: Follow Artist, Like, Review, or Save to Wishlist
    Client->>API: POST /api/wishlist | /api/social/*
    API->>DB: Persist under authenticated user

    Note over Listener,DB: 4. Cart, Simulated Checkout & Collection
    Listener->>Client: Add to Cart & Checkout (Name Your Price)
    Client->>API: POST /api/orders/checkout
    API->>DB: Create order, order_items, & collection_items
    API-->>Client: 201 Created (Added to My Collection)
```

---

## 5. Optional Mood-Based Discovery Engine

Needle includes an optional **Mood-Based Discovery Engine** allowing listeners to pair an emotional mood with an optional genre filter:

- **Primary Moods**: `Dreamy`, `Energetic`, `Calm`, `Melancholic`, `Focused`, `Atmospheric`
- **Genre Affinity (Optional)**: `Ambient`, `Indie Rock`, `Electronic`, `Jazz`, `Lo-fi`, `Alternative`, `Folk`, `Experimental`
- **Session History**: Accepts `excludedAlbumIds` to prevent repeated recommendations during a session.

### Scoring Formula
$$\text{Score}(A) = w_m \cdot S_{\text{mood}}(A, M) + w_g \cdot S_{\text{genre}}(A, G) + w_u \cdot \text{Uniqueness}(A) - P_{\text{rep}}(A, H)$$

Where:
- $S_{\text{mood}}(A, M) = 1.0$ if primary mood matches, $0.6$ if secondary mood matches, $0.1$ otherwise.
- $S_{\text{genre}}(A, G) = 1.0$ if primary genre matches, $0.5$ if in secondary genres, $0.0$ if omitted.
- $P_{\text{rep}}(A, H) = \infty$ if album ID $\in H$ (De-duplication).
- Weights: $w_m = 0.60, w_g = 0.30, w_u = 0.10$.

Each recommendation returns a match score, a contextual explanation, a recommended highlight track, and optional spoken editorial narration.

---

## 6. ElevenLabs Voice Narration ("Needle Voice") Subsystem

```mermaid
flowchart TD
    Req["Narration Request (Album ID + Text)"] --> Hash["Compute SHA-256 Hash of Text"]
    Hash --> CheckCache{"Exists in Disk/Memory Cache?"}
    
    CheckCache -- YES --> ReturnCache["Return Cached Audio Buffer / Base64 (0 Credits Spent)"]
    
    CheckCache -- NO --> CheckKey{"ELEVENLABS_API_KEY Configured?"}
    
    CheckKey -- YES --> CallAPI["Call ElevenLabs REST API<br/>/v1/text-to-speech/{voice_id}"]
    CallAPI --> APISuccess{"HTTP 200 OK?"}
    
    APISuccess -- YES --> SaveCache["Save MP3 to Cache Directory"]
    SaveCache --> ReturnAudio["Return Audio Base64 + Audio Content Type"]
    
    APISuccess -- NO (Rate Limit / Quota) --> Fallback["Activate Graceful Fallback Mode"]
    CheckKey -- NO --> Fallback
    
    Fallback --> GenSim["Generate Simulated Audio / Clean Transcript"]
    GenSim --> ReturnFallback["Return 200 OK with isSimulated: true & Narration Text"]
```

### Credit Management & Protection Strategy
1. **SHA-256 Content Hashing**: Prevents redundant ElevenLabs API consumption across repeated requests for the same narration text and voice ID.
2. **Graceful Fallback Mode**: If `ELEVENLABS_API_KEY` is omitted, invalid, or rate-limited, the API returns structured transcript text and a synthesized WAV audio buffer (`isSimulated: true`) so the UI remains fully functional.
3. **Server-Side Key Isolation**: `ELEVENLABS_API_KEY` is read exclusively on the backend (`/api/voice/narrate`).

---

## 7. Render Workflows Discovery Pipeline

The discovery engine is also exposed via **Render Workflows** (`workflow/`), enabling multi-stage execution for catalogue filtering and batch jobs:

```mermaid
flowchart LR
    subgraph RenderWorkflows["Render Workflow Discovery Execution"]
        S1["Stage 1: Input Validation"] --> S2["Stage 2: Filter Exclusions"]
        S2 --> S3["Stage 3: Vector Scoring"]
        S3 --> S4["Stage 4: Narrative Synthesis"]
        S4 --> S5["Stage 5: Audio Generation"]
    end
    
    Trigger["HTTP POST /api/workflow/discover"] --> RenderWorkflows
    RenderWorkflows --> Result["WorkflowDiscoverResponse (Run ID, Stages, Recommendations)"]
```

### Stage Breakdown
- **Stage 1 (Filter Validation)**: Validates mood and genre parameters against the catalogue taxonomy.
- **Stage 2 (Exclusion Filtering)**: Filters out albums excluded for the current session.
- **Stage 3 (Vector Scoring)**: Computes weighted affinity scores across mood vectors and genre tags.
- **Stage 4 (Narrative Synthesis)**: Composes tailored editorial commentary explaining the selection.
- **Stage 5 (Response Packaging)**: Emits structured telemetry and match results ready for playback and narration.

---

## 8. Data Models & API Specifications

### Core Data Models (`server/src/types/index.ts` & `client/src/types/index.ts`)
```typescript
export interface Album {
  id: string;
  slug?: string;
  title: string;
  artistId: string;
  artistName: string;
  coverUrl: string;
  releaseDate: string;
  genre: Genre;
  secondaryGenres: string[];
  moods: Mood[];
  description: string;
  editorialNote: string;
  price: number;
  cassettePrice?: number;
  vinylPrice?: number;
  tracks: Track[];
  featured?: boolean;
  isPublished?: boolean;
  isSample?: boolean;
  tags: string[];
  playCount?: number;
  favoriteCount?: number;
  likeCount?: number;
}

export interface Track {
  id: string;
  albumId?: string;
  title: string;
  trackNumber: number;
  duration: number; // in seconds
  audioUrl: string;
  previewUrl?: string;
  playCount?: number;
}
```

### API Route Groups (`server/src/routes/index.ts`)
| Prefix | Description |
| :--- | :--- |
| `/api/health` | Service health status and uptime |
| `/api/auth` | Auth configuration status and authenticated user info |
| `/api/profiles` | Current user profile (`GET/PUT /me`), artist activation, and public profiles (`/:username`) |
| `/api/albums` | Filterable catalogue (`q`, `genre`, `mood`) and album details |
| `/api/artists` | Artist directory and individual artist discography/details |
| `/api/genres` | Genre directory and genre-filtered releases |
| `/api/social` | Follows, album likes, reviews/comments, and listening history |
| `/api/wishlist` | Saved listener wishlist management |
| `/api/cart` | Shopping cart CRUD (`GET`, `POST`, `PUT /:itemId`, `DELETE`) |
| `/api/orders` | Order history and simulated checkout (`POST /checkout`) |
| `/api/collection` | Listener owned collection retrieval and simulated acquisition |
| `/api/dashboard` | Artist dashboard overview, album/track CRUD, track reordering, and announcements |
| `/api/uploads` | Authenticated image (`avatars`, `artist-images`, `album-artwork`) and audio (`audio-previews`) uploads |
| `/api/discover` | Optional deterministic mood & genre discovery recommendation |
| `/api/voice` | ElevenLabs voice narration proxy, streaming, voices, and status |
| `/api/workflow` | Render Workflow multi-stage discovery execution |

---

## 9. Security & Privacy Architecture

- **Server-Side Secret Isolation**: `ELEVENLABS_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `RENDER_API_KEY` remain strictly on the backend. Only public `VITE_*` configuration (`VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) is exposed to the Vite client bundle.
- **Database Row Level Security**: Every table in Supabase enforces RLS so users can only modify their own profiles, carts, orders, collections, wishlists, social actions, and artist releases.
- **CORS Hardening**: Express enforces configured `CLIENT_ORIGIN` rules.
- **Simulated Financial Transactions**: Cart checkout and album purchases explicitly disclose that purchases are simulated and no real payment processing occurs.
- **Royalty-Free Audio & Original Branding**: Audio previews use open-licensed Creative Commons tracks, user-uploaded previews, or Web Audio synthesis, paired with Needle's original dark editorial brand identity.
