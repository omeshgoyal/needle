# Needle - Independent Sounds. Editorial Depth.

> "Drop the needle on independent sound."
> An independent music marketplace and digital crate-digging platform inspired by Bandcamp, built with dark editorial aesthetics, Supabase Auth and PostgreSQL persistence, artist publishing tools, Needle Fair Discovery algorithmic recommendations, ElevenLabs voice narration, and Render Workflows.

Live Production URL: https://needle-mocha.vercel.app
Repository: https://github.com/omeshgoyal/needle.git

---

## Table of Contents

1. Project Overview
2. Technology Stack
3. Features
4. Needle Fair Discovery - Our Beat Point
5. Admin Guide
6. Artist Guide
7. ElevenLabs Integration Guide
8. Render Deployment and Render Workflows Guide
9. Vercel Deployment Guide
10. Supabase Setup Guide
11. Architecture Diagram
12. Use of AI Tools Disclosure
13. Mocked or Simulated Features

---

## 1. Project Overview

### Platform Name and Purpose
Needle is an independent digital music marketplace and discovery platform designed as a dedicated alternative to algorithmic streaming monopolies and opaque playlist gatekeeping. Inspired by the direct-to-fan ethos of Bandcamp, Needle combines tactile editorial design, liner notes, and transparent commerce with an algorithmic discovery engine that guarantees equitable visibility for emerging independent artists.

### Target Audience
- Independent Music Fans and Crate Diggers: Listeners who seek complete albums, physical formats (vinyl, cassettes), liner notes, and direct financial connections to the artists they support.
- Independent Artists and Record Collectives: Musicians, self-releasing artists, and boutique labels who require direct storefront management, transparent revenue tracking, fan communication channels, and fair catalog discoverability without paying for promotional placement.
- Music Curators and Editors: Independent reviewers and genre archivists who craft listening guides and editorial spotlights.

### Problem Statement and Solution
- Problem: Modern streaming platforms prioritize major-label catalog repetition, pay-to-play playlist insertions, and engagement-maximizing black-box machine learning models. Emerging independent artists face an asymmetric visibility barrier where the top one percent of creators receive over ninety percent of all algorithmic recommendations.
- Solution: Needle implements a deterministic, weighted algorithmic engine called Fair Discovery. Needle pairs listening affinity scoring with an automated exposure-balancing multiplier that elevates lesser-exposed, emerging artists in every recommendation row. Fans discover genuine independent gems, and emerging artists receive predictable, unbought visibility.

### Core Value Proposition
- Direct Artist Support: Fan purchases directly support independent artists across digital downloads, vinyl pressings, and physical merchandise.
- Algorithmic Fairness: Transparent, mathematical recommendation scoring without generative black boxes or pay-for-placement bias.
- Editorial Warmth: A tactile dark editorial interface paired with optional ElevenLabs voice narration for liner notes and artist biographies.

---

## 2. Technology Stack

### Frontend Architecture
- Core Framework: React 18.3.1 with TypeScript 5.6
- Build Tool and Dev Server: Vite 6.4.6
- Client Routing: React Router DOM 6.28.0 (browser history, nested routes, deep linking)
- Styling: Tailwind CSS 3.4.17 with PostCSS and Autoprefixer
- UI Icons: Lucide React 0.468.0
- Audio Engine: HTML5 Web Audio API with native browser audio buffering and synthesized PCM fallback

### Backend Architecture and Runtimes
- Runtime: Node.js 18+ (tested on Node 20 LTS and Node 22 LTS)
- Web Server Framework: Express 4.21.2
- Language and Execution: TypeScript 5.6 with tsx 4.19.2 for runtime execution
- Middleware: CORS 2.8.5, Multer 2.5.0 (multipart file uploads), Express JSON and URL-encoded body parsers
- Process Management: Graceful SIGINT and SIGTERM handlers binding to 0.0.0.0 and dynamic PORT

### Database, Authentication, and Storage
- Database: Supabase PostgreSQL 15 with Row-Level Security (RLS)
- Client Authentication: Supabase Auth (GoTrue) with JWT bearer tokens and browser session management
- Service Role Administration: @supabase/supabase-js 2.119.2 for backend role enforcement
- Object Storage: Supabase Storage S3-compatible buckets for avatars, artist banners, album covers, and audio previews

### Background Workflows and External Integrations
- Workflow Engine: Render Workflows via @renderinc/sdk 0.1.0-alpha.26
- Voice Synthesis: ElevenLabs Official REST API (Text-to-Speech)
- Deployment Targets: Vercel (Frontend SPA and API rewrites) and Render (Web Services and Background Workers)

### Key Dependencies and Versions
| Package | Version | Layer | Purpose |
|---|---|---|---|
| react | 18.3.1 | Client | Declarative UI rendering |
| react-router-dom | 6.28.0 | Client | Client-side routing and URL state |
| tailwindcss | 3.4.17 | Client | Utility-first responsive design |
| express | 4.21.2 | Server | REST API routing and middleware |
| @supabase/supabase-js | 2.119.2 | Shared | Database query builder and Auth client |
| @renderinc/sdk | 0.1.0-alpha.26 | Workflow | Render Workflows SDK orchestration |
| typescript | 5.6.3 | Monorepo | Static type safety across workspaces |

---

## 3. Features

### High-Level Platform Capabilities
- Dual-Mode Persistence: Operates with remote Supabase PostgreSQL when connected, and gracefully falls back to in-memory state during offline development or testing.
- Monorepo Architecture: Unified npm workspace comprising client, server, and workflow packages.
- Zero External Tracker Overhead: No third-party ad networks, telemetry trackers, or invasive analytics.

### Listener Features
- Editorial Catalog Browsing: Dynamic Hero showcase, genre hubs across 8 distinct musical territories, and instant search by title, artist, or tag.
- Persistent Audio Player: Uninterrupted bottom playback bar supporting track scrubbing, queue management, volume controls, and track looping.
- Needle Fair Discovery: Five personalized algorithmic discovery feeds explaining the exact listening data behind every recommendation.
- Digital and Physical Cart: Multi-item cart with support for digital albums, vinyl pressings, cassettes, and Name-Your-Price contributions.
- Collection and Wishlist: Instant library saving, personal collection inventory with digital download access, and public or private collection toggles.
- Social Community: Artist following, release likes, verified fan comments and reviews, and real-time activity timelines.
- ElevenLabs Voice Liner Notes: On-demand spoken descriptions of album background, sonic moods, and artist biographies.

### Artist Features
- Seamless Onboarding: Multi-step artist seller application with genre selection, musical samples, social links, and identity verification.
- Creator Dashboard: Centralized analytics tracking album plays, fan wishlist saves, total revenue, and listener followers.
- Catalog Management: Create and publish albums, assign primary and secondary genres, define mood tags, upload cover artwork, and add full tracklists.
- Merchandise and Inventory: Create physical merchandise products (vinyl, cassettes, t-shirts), define product variants with individual pricing, and track inventory stock.
- Direct-to-Fan Announcements: Publish studio updates and tour announcements directly to followers.
- Download Codes: Generate and distribute promotional redeem codes for albums with batch tracking.

### Admin Features
- Protected Admin Console: Route-level RBAC requiring verified administrator roles.
- Seller Application Review: Comprehensive inspection of applicant identity, portfolio links, sample tracks, and proposed catalog.
- Application Decisioning: One-click approval with automatic artist profile activation, or rejection with mandatory reviewer notes.
- Moderation Controls: Ability to inspect platform audit logs, manage content reports, suspend offending accounts, and configure global genres.

---

## 4. Needle Fair Discovery - Our Beat Point

Needle Fair Discovery is the defining beat point of our platform. It is a deterministic, algorithm-based recommendation system designed to replace opaque recommendation black boxes with transparent, mathematically verifiable fairness.

### Why Traditional Algorithm Over AI and LLMs
1. Determinism and Verifiability: Large language models hallucinate musical connections, introduce latency (1 to 3 seconds per recommendation batch), and incur non-trivial API billing costs. A deterministic algorithm executes in sub-millisecond time and produces explainable results.
2. Resistance to Popularity Feedback Loops: Standard collaborative filtering and neural recommendation models suffer from a fundamental bias: items with the most interactions receive the strongest gradients, burying new releases. Our algorithmic engine explicitly counteracts this with mathematical exposure balancing.
3. Zero Listener Profiling or Surveillance: Neural recommendation engines require extensive cross-site profiling and behavioral feature stores. Needle computes affinity vectors solely from direct, explicit interactions inside the platform.

### How Personalization Works (The 8 Input Vectors)
Needle aggregates user affinity using eight distinct data points, giving meaningful listening activity higher weight than accidental clicks:
1. Repeated Plays: Albums played more than once receive an exponential multiplier (playCount times 4.0 points, capped at 25 points) to prioritize deep engagement over superficial clicks.
2. Listening Duration: Plays sustained for greater than 60 seconds receive double the weight (2.0x) of partial previews (1.0x).
3. Interaction Recency: Activity within the last 48 hours is weighted at 2.0x; activity within the last 7 days is weighted at 1.5x; older activity scales to 1.0x.
4. Genre Affinity: Every completed play, wishlist save, and purchase increments the weight of both the primary genre (+3.0 pts) and secondary genres (+1.5 pts).
5. Followed Artists: Artists explicitly followed by the listener add +5.0 points to that artist and +3.0 points to each of the artist's registered genres.
6. Wishlist Saves: Explicit intent to purchase or revisit adds +3.0 points to the album's genre and +2.5 points to the artist.
7. Collection Purchases: Completed orders represent the highest conviction signal, contributing +6.0 points to the genre and +5.0 points to the artist.
8. Explored Albums: Visiting album detail pages and reading liner notes adds baseline interest signals to candidate scoring.

### Fair Discovery: Balancing Established and Emerging Exposure
- Emerging Artist Identification: An artist is identified as emerging when their follower count falls within the lower 40th percentile of the platform catalog (or below 1,250 followers).
- The Fairness Multiplier: Candidate albums by emerging artists receive a 1.5x fairness score multiplier plus an automatic baseline boost of +8.0 points. This mathematical uplift ensures emerging artists with matching genres outrank established artists who would otherwise dominate recommendations due to pure play count volume.
- Catalog Saturation Prevention: A single artist cannot occupy more than one slot in any given section, preventing catalog dominance.
- Temporal Diversity Rotation: A daily pseudorandom hash seed shifts the ranking within score ties so that different emerging artists surface across morning and evening sessions.

### The 5 Recommendation Sections
1. For You: The listener's personalized core mix, blending high-affinity genres with guaranteed emerging artist slots.
2. Because You Listen To [Top Genre / Top Artist]: Direct contextual affinity anchored to the user's most spun artist or dominant genre.
3. Discover Emerging Artists: Dedicated Fair Discovery showcase prioritizing rising independent talents whose sonic signatures match user preferences.
4. Explore Beyond Your Taste: A musical horizon expander featuring high-quality releases strictly outside the user's top two genres to stimulate serendipity.
5. Recently Added For You: The latest direct digital and physical drops across the catalog matching user preferences.

### Recommendation Explanations
Every album card in the Fair Discovery interface displays an explicit, human-readable reason for its appearance:
- "Based on your listening history in Ambient"
- "Because you listen to The Midnight Telegraph"
- "An emerging artist matching your Indie Rock taste"
- "Repeated listening favorite"
- "Explore beyond your routine: Folk"

### New User Handling
When a visitor has no listening history, wishlist saves, or follows, Needle executes a balanced cold-start curation:
- Foundational staff picks establish essential platform touchpoints.
- Emerging artists with low follower counts are immediately highlighted in equal proportion.
- Diverse sonic genres (from Ambient to Experimental Jazz) are exposed to invite initial listener preference signals.

### Data Points and Scoring Weights Table
| Input Vector | Trigger Condition | Point Weight | Rationale |
|---|---|---|---|
| Collection Purchase | User buys album format | +6.0 Genre, +5.0 Artist | Maximum financial and artistic conviction |
| Followed Artist | User clicks Follow | +5.0 Artist, +3.0 Genres | Explicit ongoing artistic interest |
| Wishlist Save | User clicks Wishlist | +3.0 Genre, +2.5 Artist | High future purchase intent |
| Long Play Duration | Track playback > 60s | 2.0x Duration Multiplier | Active immersion vs accidental click |
| Repeated Plays | 2 or more plays | playCount * 4.0 (max 25) | Deep musical affinity |
| Recency Boost | Played within 48h | 2.0x Recency Multiplier | Reflects current listening mood |
| Emerging Artist Boost | Follower count <= 40th % | 1.5x Multiplier + 8.0 pts | Fair Discovery Beat Point visibility |

### Illustrative Recommendation Walkthrough
1. Initial State: Listener "Alex" signs in and plays three tracks from "Glass Houses and Silver Wire" by post-punk band The Midnight Telegraph (duration: 180s each, recency: today). Alex also follows The Midnight Telegraph and adds indie rock album "Neon Street Reflections" to their wishlist.
2. Vector Calculation:
   - Genre "Indie Rock" weight: (3 plays * 2.0 duration * 2.0 recency * 1.5 base) + (3.0 follow) + (3.0 wishlist) = 24.0 points.
   - Artist "The Midnight Telegraph" weight: (3 * 2.0 * 2.0 * 1.5) + (5.0 follow) = 23.0 points.
3. Candidate Evaluation:
   - Candidate A (Established): Indie Rock artist with 3,600 followers. Base score = 24.0 * 3.0 = 72.0. No emerging multiplier. Final score = 72.0.
   - Candidate B (Emerging): Rising Indie Rock artist with 420 followers. Base score = (24.0 * 3.0) + 15.0 genre match = 87.0. Emerging boost = 87.0 * 1.5 + 8.0 = 138.5.
4. Output Generation: Candidate B ranks above Candidate A in "For You" and takes the top slot in "Discover Emerging Artists" with the badge "Emerging Artist" and explanation "An emerging artist matching your Indie Rock taste". Candidate A appears in "Because You Listen To The Midnight Telegraph".

### Explicit Statement of Determinism
Needle Fair Discovery is a pure, deterministic, mathematical scoring algorithm. It does NOT use artificial intelligence, deep learning, neural networks, large language models, or predictive generative inference. All recommendation scores can be audited, reproduced, and verified directly from stored database rows.

---

## 5. Admin Guide

### Accessing the Admin Dashboard
- Route: `/admin`
- Permissions: Restricted to users possessing the `admin` role in `public.user_roles` or verified administrator credentials.
- Protected Handshake: Navigating to `/admin` invokes `GET /api/admin/stats` and `GET /api/applications`. If the client lacks administrative privileges, the server responds with HTTP 403 Forbidden, and the UI displays the Admin Authorization Required security card with a redirect to `/auth`.

### Creating the Initial Admin User
In local development or a new Supabase deployment, grant admin rights using either SQL or backend environment seeding:

```sql
-- In Supabase SQL Editor:
INSERT INTO public.user_roles (user_id, role)
VALUES ('<YOUR_SUPABASE_USER_UUID>', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;
```

Alternatively, running with `NODE_ENV=test` recognizes test tokens prefixed with `admin:` or `admin-` automatically.

### Admin Capabilities and Limitations
- Capabilities:
  - Inspect system overview metrics: total listeners, approved artists, pending applications, and simulated revenue volume.
  - Review all submitted and under-review artist applications with complete profile information.
  - Approve artist applications, instantly assigning the `artist` role.
  - Reject applications with mandatory feedback notes delivered to the applicant.
  - Inspect audit log events detailing administrator actions and timestamps.
  - View content reports and manage global genre tags.
- Limitations:
  - Administrators cannot alter financial transactions or extract payment tokens.
  - Service role database keys are never accessible through client interfaces.

### Step-by-Step Approval and Rejection Workflows
1. Application Intake: An applicant submits their artist application at `/apply`. The application enters `submitted` status and increments the pending applications counter.
2. Review: The administrator navigates to `/admin`, selects the "Artist Applications" tab, and clicks "Review" on an application.
3. Detailed Inspection: The administrator evaluates the applicant's proposed artist name, biography, genres, location, and social links.
4. Approval Action: The administrator enters an optional note and clicks "Approve Application". The backend executes `PUT /api/applications/:id` with action `approve`, updates `artist_applications.status = 'approved'`, grants the `artist` role in `user_roles`, and creates an approved `artists` record linked to the applicant's `owner_id`.
5. Rejection Action: If the application lacks required materials, the administrator enters a mandatory explanation into the review notes field and clicks "Reject Application". The backend sets `status = 'rejected'`, preserving the reviewer's note so the applicant can revise and resubmit.

---

## 6. Artist Guide

### Applying for an Artist Account
1. Create a Needle listener account at `/auth`.
2. Navigate to `/apply` or click "Apply as Artist" in the navigation bar.
3. Complete the artist seller application form:
   - Artist or Collective Name
   - Primary Musical Genre and Secondary Influences
   - Location / Hometown
   - Artist Biography and Sonic Background
   - External Links (Bandcamp, SoundCloud, Website, Social Channels)
4. Submit the application. Your application enters the secure review queue.

### What Happens After Approval
Once an administrator approves your application:
1. Your account status updates to approved.
2. When you next log in or visit `/profile`, the application indicates approval and surfaces the "Activate Artist Profile" action.
3. Clicking "Activate Artist Profile" links your user account to the platform artist registry and provisions your custom storefront.

### Artist Profile Activation Flow
Under the hood, `POST /api/profiles/activate-artist` verifies your approved application or role, sets `profiles.is_artist = true`, establishes `artists.owner_id = req.user.id`, and provisions your public artist slug (e.g. `/artist/your-artist-name`). Once activated, the navigation bar immediately displays your "Artist Studio" link.

### Dashboard Features and Capabilities
Visiting `/dashboard` provides direct management tools:
- Studio Overview: Real-time play count, followers, orders, and simulated revenue.
- Release Publisher: Create and publish digital releases.
- Tracklist Manager: Upload MP3 or WAV audio files, edit track numbers, and drag-and-drop to reorder tracks.
- Merchandise Store: Add physical items (vinyl pressings, cassettes, apparel) with variant options and stock counts.
- Broadcast Announcements: Publish news bulletins directly to the feeds of listeners who follow your artist profile.

### Publishing Releases and Merchandise
1. In the Artist Dashboard, navigate to "Releases" and click "New Release".
2. Enter the album title, release date, pricing across digital, cassette, and vinyl formats, description, and editorial notes.
3. Upload high-resolution square cover art (minimum 1000x1000px).
4. Add tracks individually by entering track titles, audio preview URLs, and duration in seconds.
5. Click "Publish Album". Your record immediately appears in the complete independent catalog and enters the Fair Discovery engine.

---

## 7. ElevenLabs Integration Guide

### Overview and Capabilities of ElevenLabs
ElevenLabs is an industry-leading voice AI research and audio generation platform providing realistic, emotionally resonant speech synthesis across languages and styles. Its suite of platform capabilities includes:

1. Text to Speech: Converts written text into natural, nuanced spoken audio across hundreds of lifelike voices and multiple languages.
2. Speech to Text: Transcribes spoken audio recordings into accurate, timestamped text transcripts.
3. Music Generation: Generates complete instrumental or vocal musical compositions from descriptive text prompts.
4. Sound Effects: Synthesizes rich foley, ambient backgrounds, and audio sound effects from natural language briefs.
5. Voice Design: Creates entirely novel synthetic voices by adjusting age, gender, accent, and style parameters.
6. Voice Library: A community-shared repository of community and studio voices available for licensing and synthesis.
7. Voice Changer: Transforms audio recordings from one voice identity into another while preserving original cadence and intonation.
8. Voice Isolator: Extracts clean dialogue and vocals from noisy, reverbed, or degraded audio recordings.
9. Dubbing: Translates video and audio content into dozens of languages while matching the speaker's original voice characteristics.
10. Voice Agents: Powers conversational, low-latency conversational AI agents for real-time customer and voice interactions.
11. Text to Dialogue: Generates multi-character conversational speech performances with distinct speakers from structured screenplays.

### Integrated Needle Feature: Spoken Liner Notes
Needle integrates ElevenLabs Text-to-Speech exclusively for spoken album liner notes, editorial curations, and artist biographies. When exploring an album or artist page, listeners can click "Listen to Description" to hear an articulate, warm spoken narration describing the record's analog recording techniques, instrumentation, and emotional atmosphere.

### Architectural Flow and Security
```
[ Browser Client ]
       |
       |  POST /api/voice/narrate  { text, albumId, mood }
       v
[ Needle Express Backend ]
       |
       |-- 1. Check in-memory & disk SHA-256 audio cache
       |      (If found: return cached audio buffer immediately)
       |
       |-- 2. If not cached: Call ElevenLabs REST API
       |      POST https://api.elevenlabs.io/v1/text-to-speech/{voiceId}
       |      Headers: "xi-api-key: process.env.ELEVENLABS_API_KEY"
       |
       |-- 3. Cache audio buffer on disk and memory
       v
[ Client VoiceNarrator Component ]
       |
       |-- Receives base64 audio and plays via HTML5 Audio element
```

Security Guarantee: `ELEVENLABS_API_KEY` resides strictly on the backend server. It is never exposed in client bundles, Vite environment variables, or client HTTP responses.

### Graceful Fallback Mode
If `ELEVENLABS_API_KEY` is omitted, invalid, or exhausted, Needle automatically activates its graceful fallback mode. The server generates a 44.1kHz 16-bit PCM WAV audio buffer and returns `isSimulated: true`. The client VoiceNarrator component receives and plays the audio without breaking the user experience or throwing client-side runtime errors.

### Official Documentation
- ElevenLabs Documentation: https://elevenlabs.io/docs
- Text to Speech API Reference: https://elevenlabs.io/docs/api-reference/text-to-speech

### Setup Instructions
1. Create an account at https://elevenlabs.io and obtain an API key from Profile Settings -> API Keys.
2. In `server/.env`, set:
   ```env
   ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
   ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM
   ```
3. Verify narration locally by running the automated ElevenLabs verification suite:
   ```bash
   npm --prefix server run test
   ```

---

## 8. Render Deployment and Render Workflows Guide

### Overview of Render Platform Services
Render is a modern cloud application platform providing unified infrastructure for web applications, background tasks, and managed databases:

1. Web Services: Fully managed servers running Docker containers, Node.js, Python, Ruby, Go, or Rust with automatic SSL, zero-downtime deploys, and HTTP routing.
2. Static Sites: High-performance globally distributed CDN hosting for frontend single-page applications and static builds.
3. Background Workers: Continuously running non-HTTP compute services designed for queue consumers, event listeners, and data synchronization workers.
4. Cron Jobs: Scheduled task runners executing commands or scripts on periodic crontab intervals.
5. Workflows: Managed, fault-tolerant background execution graphs that run multi-step tasks with automatic retries and state tracking.
6. PostgreSQL: Fully managed PostgreSQL database instances with automated backups, point-in-time recovery, and connection pooling.
7. Key Value: Fast, fully managed Redis-compatible key-value storage for caching and transient session management.
8. Environment Variables and Secrets: Centralized secret management with environment groups and encrypted storage.
9. Logs and Metrics: Built-in structured log streaming, CPU/memory telemetry, health check probes, and deployment rollbacks.

### Services Used in Needle
- Render Web Service: Deploys the Needle Express backend API (`server/`) with dynamic port binding and zero-downtime deployments.
- Render Background Worker / Workflows: Houses the discovery pipeline runner (`workflow/src/discoveryWorkflow.ts`).

### Backend Deployment Instructions on Render
1. Create a new Web Service on Render linked to your GitHub repository.
2. Configure settings:
   - Environment: `Node`
   - Root Directory: `server`
   - Build Command: `npm install && npm run build`
   - Start Command: `npm run start`
   - Health Check Path: `/api/health`
3. Add Environment Variables:
   - `NODE_ENV=production`
   - `CLIENT_ORIGIN=https://needle-mocha.vercel.app`
   - `SUPABASE_URL=https://<your-project>.supabase.co`
   - `SUPABASE_ANON_KEY=<your-anon-key>`
   - `SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>`
   - `ELEVENLABS_API_KEY=<your-optional-key>`
   - `ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM`
4. Deploy the service. Verify deployment via `GET https://<your-render-url>/api/health`.

### Render Workflows Architecture
Render Workflows provide resilient, code-defined background job pipelines that survive transient network interruptions and process restarts.

- How Workflows Operate: A Workflow consists of sequential or parallel stages called Steps. Each step executes a discrete unit of work, persists its output to the workflow state store, and passes results to downstream steps. If a step fails, the workflow engine retries that specific step according to configured backoff policies without restarting the entire pipeline.
- Needle Implementation: Needle implements a 3-stage discovery processing workflow (`workflow/src/discoveryWorkflow.ts`):
  - Stage 1 (Ingestion): Validates user preference vectors and filters candidate album pools.
  - Stage 2 (Acoustic Matrix): Calculates harmonic affinity across mood and genre weights.
  - Stage 3 (Narration Synthesis): Invokes ElevenLabs to synthesize spoken recommendations for the top-matched release.
- Execution Modes: The workflow can be triggered via HTTP (`POST /api/workflow/discover`), invoked via CLI (`npm run cli:workflow`), or executed as a Render background worker.

### Official Documentation
- Render Platform Documentation: https://render.com/docs
- Render Workflows Documentation: https://render.com/docs/workflows

---

## 9. Vercel Deployment Guide

Needle's frontend is deployed and live on Vercel at `https://needle-mocha.vercel.app`.

### Build Settings and Configuration
- Framework Preset: Vite
- Root Directory: `./` (Monorepo root)
- Build Command: `npm run build`
- Output Directory: `client/dist`
- Install Command: `npm install`

### Vercel Routing Configuration (`vercel.json`)
The root `vercel.json` coordinates SPA client routing and serverless API proxying:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "buildCommand": "npm run build",
  "outputDirectory": "client/dist",
  "functions": {
    "api/index.js": {
      "includeFiles": "server/dist/**"
    }
  },
  "rewrites": [
    {
      "source": "/api",
      "destination": "/api/index.js"
    },
    {
      "source": "/api/:path*",
      "destination": "/api/index.js"
    },
    {
      "source": "/((?!api(?:/|$)).*)",
      "destination": "/index.html"
    }
  ]
}
```

### Environment Variables Configured on Vercel
- `VITE_API_BASE_URL`: Left empty or set to `/api` for same-origin proxying.
- `VITE_SUPABASE_URL`: `https://tenjkclwomqxutvrjjvx.supabase.co`
- `VITE_SUPABASE_ANON_KEY`: Public publishable anonymous key for client authentication.
- `NODE_ENV`: `production`

### Verification Steps
1. Navigate to `https://needle-mocha.vercel.app` in a browser.
2. Verify that the homepage renders the Hero editorial pick and Needle Fair Discovery sections.
3. Test nested route direct refreshes:
   - `https://needle-mocha.vercel.app/album/album-resonance-in-grey`
   - `https://needle-mocha.vercel.app/artist/artist-sora-drift`
4. Test API routing: `https://needle-mocha.vercel.app/api/health` returns status `ok`.
5. Test Fair Discovery endpoint: `https://needle-mocha.vercel.app/api/discover/fair` returns 200 with 5 sections.

---

## 10. Supabase Setup Guide

### Project Creation
1. Create a Supabase account and start a new project at https://supabase.com/dashboard.
2. Note your Project URL, Anon Key, and Service Role Key under Project Settings -> API.

### Database Schema Migrations
Apply the migrations located in `supabase/migrations/` sequentially using the Supabase SQL Editor:
1. `001_initial_schema.sql`: Core tables (`profiles`, `artists`, `genres`, `albums`, `tracks`, `carts`, `orders`, `user_collections`, `wishlist`, `likes`, `comments`, `listening_history`, `announcements`).
2. `002_rls_policies.sql`: Enables RLS and attaches owner-scoped read/write security policies.
3. `003_storage_buckets.sql`: Provisions storage buckets (`avatars`, `artist-images`, `album-artwork`, `audio-previews`).
4. `004_table_grants.sql`: Grants schema permissions to `authenticated`, `anon`, and `service_role`.
5. `005_user_roles.sql`: Defines `user_roles` table for RBAC (`admin`, `artist`, `listener`).
6. `006_artist_applications.sql`: Provisions `artist_applications` table for seller review workflows.

### Seeding Catalog Data
Populate the 8 genres, 18 artists, 34 albums, and 125 sample tracks by executing `supabase/seed.sql` in the SQL Editor, or run:
```bash
npm --prefix server run seed
```

---

## 11. Architecture Diagram

```mermaid
flowchart TD
    subgraph Clients["Listener & Artist Clients"]
        Browser["Web Browser (React 18 SPA)"]
    end

    subgraph Vercel["Vercel Cloud Edge"]
        VercelCDN["Vercel Edge Network / Static Assets"]
        VercelRewrite["Serverless API Proxy (/api/*)"]
    end

    subgraph Backend["Needle Backend Architecture"]
        ExpressServer["Express API Server (Port 5001 / Render)"]
        FairEngine["Fair Discovery Algorithmic Engine"]
        VoiceService["Voice Narration Service"]
        WorkflowBridge["Render Workflows Bridge"]
    end

    subgraph SupabaseCloud["Supabase Platform"]
        SupaAuth["Supabase Auth (GoTrue JWT)"]
        SupaDB[("PostgreSQL 15 (RLS Protected)")]
        SupaStorage["Supabase S3 Storage Buckets"]
    end

    subgraph ExternalServices["External Microservices"]
        ElevenLabsAPI["ElevenLabs Text-to-Speech API"]
        RenderWorkflows["Render Workflows Runner"]
    end

    Browser -->|HTTP GET / Assets| VercelCDN
    Browser -->|REST API Requests| VercelRewrite
    VercelRewrite -->|Proxy /api/*| ExpressServer
    
    Browser -->|Direct Auth Tokens| SupaAuth
    ExpressServer -->|Service Role Verification| SupaAuth
    ExpressServer -->|Queries with RLS| SupaDB
    ExpressServer -->|Artwork & Audio Buffers| SupaStorage
    
    ExpressServer --> FairEngine
    FairEngine -->|Historical Affinity Data| SupaDB
    
    ExpressServer --> VoiceService
    VoiceService -->|Authenticated TTS Requests| ElevenLabsAPI
    VoiceService -->|Disk Cache (.cache/audio/)| ExpressServer
    
    ExpressServer --> WorkflowBridge
    WorkflowBridge -->|Execute Multi-Stage Task| RenderWorkflows
```

---

## 12. Use of AI Tools Disclosure

In the spirit of complete transparency for hackathon evaluation:
- AI Coding Assistants: Claude 3.5 Sonnet and Gemini were utilized during development.
- Areas of AI Assistance:
  - Drafting initial boilerplate Express route handlers and TypeScript interface definitions.
  - Generating sample catalog descriptions and realistic track titles for seed records.
  - Assisting in debugging Supabase PostgreSQL RLS policy syntax.
- Human Engineering and Architecture:
  - Architecture and mathematical design of the Needle Fair Discovery algorithmic scoring formula.
  - Design of the exposure-balancing fairness multiplier and emerging artist threshold logic.
  - Audio buffer streaming architecture and fallback PCM WAV synthesizer implementation.
  - Security hardening (role-based access control, service role key containment, authorization guards).
  - Vercel production build, routing configuration, and live deployment verification.

---

## 13. Mocked or Simulated Features

Certain features operate in simulated or fallback modes to ensure complete, demonstrable end-to-end functionality within hackathon scope and without requiring real banking credentials:

1. Payment Processing (Simulated Checkout):
   - Real credit cards are rejected with HTTP 400. Checkout completes in simulation mode.
   - Orders are persisted to `orders`, items are added to `collection_items`, and access to digital downloads is granted immediately without charging financial cards.
   - Rationale: Avoids requiring live Stripe credentials or processing real monetary transactions during evaluation.
2. Synthetic Voice Synthesis Fallback:
   - When an ElevenLabs API key is absent, exhausted, or rate-limited, Needle's built-in 44.1kHz PCM WAV synthesizer generates genuine audio waveforms locally.
   - Rationale: Ensures continuous evaluation without failing if external API quotas expire.
3. Sample Audio Previews:
   - Seed tracks utilize open-access SoundHelix audio stream URLs.
   - Rationale: Avoids uploading hundreds of megabytes of copyrighted master audio files to cloud storage during hackathon testing.
4. Render Workflows In-Process Pipeline:
   - The multi-stage discovery workflow (`workflow/src/discoveryWorkflow.ts`) can run in-process via Express endpoint `POST /api/workflow/discover` in addition to the standalone Render background worker.
   - Rationale: Enables instantaneous local testing without provisioning standalone paid background worker nodes.
