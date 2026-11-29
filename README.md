# Needle — Independent Sounds. Editorial Depth.

> **"Drop the needle on independent sound."**  
> An editorial-first digital crate digging platform for independent artists and discerning listeners, reimagining Bandcamp with dark editorial aesthetics, mood-driven discovery, ElevenLabs voice narration, and Render Workflows.

[![License: MIT](https://img.shields.io/badge/License-MIT-orange.svg)](https://opensource.org/licenses/MIT)
[![Build Status](https://img.shields.io/badge/Build-Passing-brightgreen.svg)]()
[![Theme](https://img.shields.io/badge/Theme-Dark%20Editorial-111111.svg)]()
[![Beat Point](https://img.shields.io/badge/Beat%20Point-Mood--based%20Discovery-F28C45.svg)]()

---

## 1. Product Concept & Positioning

### What is Needle?
Needle is a modern reimagination of **Bandcamp** designed for listeners who crave deep, intentional album listening rather than passive streaming utility playlists. Bandcamp pioneered direct artist-to-fan monetization and physical crate digging, but its discovery interface has remained virtually unchanged since 2008—relying on alphabetical genre tags, rigid text search, and static blog posts.

Needle elevates indie music discovery through:
- **An Editorial Magazine Aesthetic**: Rich onyx backgrounds (`#111111`), warm vinyl orange accents (`#F28C45`), bespoke typography, and album-centric storytelling.
- **A Frictionless 5-Step Core Loop**: Discover $\rightarrow$ Explore $\rightarrow$ Listen $\rightarrow$ Save $\rightarrow$ Purchase.
- **The ONE Beat Point — Mood-Based Discovery Engine**: Intelligent matching mapping immediate emotional headspace to indie soundscapes.
- **Needle Voice (ElevenLabs)**: Audio editorial commentary spoken aloud by an AI vinyl curator.
- **Render Workflows Pipeline**: Multi-stage asynchronous discovery pipeline for vector scoring and de-duplication.

---

## 2. Original Product Cloned & Original Visual Identity

### The Original Inspiration: Bandcamp
Needle honors Bandcamp's core values:
1. **Direct Artist Support**: Celebrating albums as complete works of art, supporting artist-set pricing and "Name Your Price" tipping.
2. **Tactile Physicality**: Digital crates, cassette/vinyl edition pricing, and permanent fan collections.
3. **High-Fidelity Audio**: Transparent album streaming with uninterrupted listening.

### Needle's Original Visual Identity
Needle is **not** a visual reskin; it establishes a completely original brand identity, color system, and design language:

```
┌────────────────────────────────────────────────────────────────────────┐
│  NEEDLE DESIGN SYSTEM PALETTE                                          │
│                                                                        │
│  • #111111 — Rich Onyx (Primary Background)                           │
│  • #1C1C1C — Card & Surface (Elevation Layer)                          │
│  • #252525 — Surface Hover                                             │
│  • #2C2C2C — Subtle Border & Divider                                   │
│  • #F28C45 — Warm Vinyl Orange (Primary Accent)                        │
│  • #E07B34 — Warm Vinyl Orange Hover                                   │
│  • #F5F1EA — Warm Cream (Primary Editorial Text)                       │
│  • #A5A5A5 — Muted Slate (Secondary & Metadata Text)                   │
│  • #6B6B6B — Subtle Timestamp Text                                     │
└────────────────────────────────────────────────────────────────────────┘
```

- **Logo & Wordmark**: Custom SVG graphic depicting a turntable tonearm and stylus dropping into the groove of a rotating vinyl record.
- **Typography**: Editorial serif headings (`Newsreader` / `Georgia`) paired with crisp geometric sans-serif (`Inter` / system sans) and monospace metadata tags (`JetBrains Mono`).
- **Brand Compliance**: 100% original design assets with zero Bandcamp trademarks, copyrighted graphics, or proprietary code.

---

## 3. The 5-Step Core Loop

Needle is built around a complete, seamless 5-step user journey:

```
  [ STEP 1: DISCOVER ] ────► [ STEP 2: EXPLORE ] ────► [ STEP 3: LISTEN ]
  Browse Editorial Hero       Inspect Album Details,      Global Audio Player Bar,
  & Curated Album Grid        Liner Notes & Artist Bio    Vinyl Turntable Animation
                                                                  │
                                                                  ▼
  [ STEP 5: PURCHASE ] ◄────────────────────────────── [ STEP 4: SAVE ]
  Simulated Artist Support &                               1-Click Wishlist Toggle
  Collection Library Unlock                                (Optimistic State Sync)
```

### Step 1: Discover
The homepage presents a magazine-grade editorial showcase. The top features the **Staff Pick of the Week** (*"Resonance in Grey"* by *Sora & The Drift*) accompanied by curator notes. Below, listeners explore a responsive grid of 16 distinct independent albums spanning 8 genres (`Ambient`, `Indie Rock`, `Electronic`, `Jazz`, `Lo-fi`, `Alternative`, `Folk`, `Experimental`).

### Step 2: Explore
Clicking any album card opens an in-depth album experience. Listeners read the artist's biographical background, location (e.g., Shibuya, Tokyo; Bristol, UK; Reykjavík, Iceland), recording equipment notes, full tracklist with durations, release dates, and cassette/vinyl editions.

### Step 3: Listen
Clicking play on any track instantly engages the **Persistent Global Audio Player Bar** anchored to the bottom of the viewport:
- Smooth play/pause toggle.
- Interactive timeline seek bar with scrub control.
- Volume slider and track duration timestamps.
- Active turntable rotation animation symbolizing the vinyl stylus in the groove.
- Uninterrupted audio playback as listeners navigate across albums and drawers.

### Step 4: Save (Wishlist)
A single click on the Heart icon saves any album to the listener's personal Wishlist:
- Instant optimistic UI feedback with `#F28C45` warm orange fill.
- Real-time synchronization with the backend API (`POST /api/wishlist`).
- Persistent storage across browser sessions.

### Step 5: Purchase & "My Collection"
Listeners click **"Buy Digital Album"** to open the **Simulated Checkout Modal**:
- Support for "Name Your Price" tip slider ($8.00 base up to $25.00+).
- Format selection (Digital FLAC/MP3, Limited Cassette, Vinyl LP).
- Clear Hackathon disclosure (*"Demo Purchase — No real payment processed"*).
- Instant addition to the listener's permanent **"My Collection"** view, complete with simulated high-resolution audio download buttons.

---

## 4. The ONE Beat Point: Mood-Based Discovery Engine

> **Needle claims strictly ONE Beat Point**: The **Mood-Based Discovery Engine**.

```mermaid
flowchart TD
    Input["Listener Selects Mood & Optional Genre<br/>(e.g., 'Dreamy' + 'Ambient')"] --> Engine["Needle Discovery Engine<br/>POST /api/discover"]
    
    subgraph Algorithm["Multi-Factor Recommendation Algorithm"]
        F1["1. Filter Excluded IDs (De-duplication)"]
        F2["2. Mood Vector Matching (Max 40 Pts)"]
        F3["3. Genre Affinity Matrix (Max 35 Pts)"]
        F4["4. Keyword & Sonic Resonance (Max 15 Pts)"]
        F5["5. Discovery & Balance (Max 10 Pts)"]
    end
    
    Engine --> F1 --> F2 --> F3 --> F4 --> F5
    F5 --> Output["Curated Match Result (Score: 80-98%)<br/>• Album & Recommended Track<br/>• Contextual Match Explanation<br/>• ElevenLabs Spoken Narration"]
```

### Why This Beats Bandcamp:
Bandcamp forces listeners to search by rigid textual genre tags or manual search queries. But music selection is fundamentally emotional. Needle enables listeners to dial directly into their emotional state:

| Mood | Sonic Characteristics | Ideal Genres |
| :--- | :--- | :--- |
| **Dreamy** | Reverb-drenched guitars, tape delays, soft synth pads | Ambient, Indie Rock, Lo-fi |
| **Energetic** | Kinetic rhythms, driving drum machines, distorted bass | Electronic, Alternative, Indie Rock |
| **Calm** | Acoustic fingerpicking, open tuning, warm drones | Folk, Ambient, Lo-fi |
| **Melancholic** | Brushed drums, minor-key piano, smoky horns | Jazz, Folk, Alternative |
| **Focused** | Repetitive tape loops, gentle polyrhythms, organic clicks | Lo-fi, Ambient, Electronic |
| **Atmospheric** | Field recordings, sub-bass rumbles, evolving drones | Ambient, Experimental, Modern Classical |

### De-Duplication Guarantee
The discovery engine tracks previously recommended album IDs during the active crate-digging session. Every subsequent click on **"Find Another Record"** excludes past recommendations, guaranteeing listeners discover fresh music on every roll.

---

## 5. ElevenLabs Voice Narration ("Needle Voice") Subsystem

Needle brings the feeling of visiting an independent record store to life through **Needle Voice**, powered by ElevenLabs Text-to-Speech API.

```
       [ Client Request ]
  POST /api/voice/narrate { albumId, mood }
              │
              ▼
  ┌──────────────────────────────────────────────┐
  │  1. Compute SHA-256 Hash of Narration Text   │
  └──────────────────────────────────────────────┘
              │
      ┌───────┴───────┐
      ▼               ▼
[ In Cache? ]   [ Not in Cache? ]
      │               │
      │ YES           ▼
      │         ┌──────────────────────────────┐
      │         │ 2. Check ELEVENLABS_API_KEY  │
      │         └──────────────────────────────┘
      │               │
      │          ┌────┴────┐
      │          ▼         ▼
      │       [ Valid ] [ Missing/429 ]
      │          │         │
      │          ▼         ▼
      │      Call API   Activate Graceful
      │      Save MP3   Fallback Mode
      │          │         │
      ▼          ▼         ▼
  [ Return Audio Base64 + Synchronized Transcript ]
```

### Credit Stewardship & Architecture
1. **Zero-Waste SHA-256 Audio Caching**: Generated speech audio is hashed by voice ID and text content (`sha256(voiceId + text)`). Audio buffers are cached in memory and on disk. Subsequent requests for the same editorial narration consume **zero ElevenLabs API credits**.
2. **Graceful Fallback Mode**: If `ELEVENLABS_API_KEY` is omitted, invalid, or reaches a rate limit, the API immediately responds with `isSimulated: true`, delivering the full editorial transcript and synthetic audio carrier. The application is **100% interactive under all conditions**.
3. **Server-Side Security**: API keys are isolated strictly on the Node.js backend. No credentials ever leak to the client JavaScript bundle.

---

## 6. Render Workflows Architecture & Pipeline

In addition to synchronous REST recommendations, Needle implements the **Render Workflows** discovery pipeline located in `needle/workflow/`.

```mermaid
sequenceDiagram
    autonumber
    participant Client as Frontend Client
    participant API as Express API Server
    participant Flow as Render Workflow Pipeline
    participant Cache as Voice & Audio Cache

    Client->>API: POST /api/workflow/discover { mood: 'Atmospheric', genre: 'Ambient' }
    API->>Flow: Execute Multi-Stage Discovery Pipeline
    Note over Flow: Stage 1: Ingestion & Taxonomy Check
    Note over Flow: Stage 2: Session De-duplication
    Note over Flow: Stage 3: Affinity & Vector Scoring
    Note over Flow: Stage 4: Match Narrative Assembly
    Note over Flow: Stage 5: Audio Narration Dispatch
    Flow->>Cache: Fetch or Generate Spoken Narration
    Cache-->>Flow: Cached MP3 Buffer / Speech Response
    Flow-->>API: WorkflowDiscoverResponse (Run ID, Telemetry, Results)
    API-->>Client: 200 OK (Render Pipeline Telemetry Displayed in UI)
```

### Render Infrastructure (`render.yaml`)
Needle is packaged with an infrastructure-as-code specification (`needle/render.yaml`) providing seamless one-click deployment on Render:
- **Web Service**: Fullstack Node.js Express server + static client hosting.
- **Workflow Worker**: Background task executor running discovery batch jobs.
- **Resource Footprint**: Engineered to run comfortably within Render's Free Tier and the $50 hackathon credit limit.

---

## 7. Local Setup Instructions & Quickstart

### Prerequisites
- Node.js (v18.0.0 or higher)
- npm (v9.0.0 or higher)

### Installation
Clone the repository and install dependencies for all packages:

```bash
# 1. Clone repository
git clone https://github.com/your-org/needle.git
cd needle

# 2. Install Server dependencies
cd server
npm install
cd ..

# 3. Install Client dependencies
cd client
npm install
cd ..

# 4. Install Workflow dependencies
cd workflow
npm install
cd ..
```

### Environment Configuration
Copy the provided environment example file:

```bash
cp .env.example .env
cp .env.example server/.env
```

`.env` configuration parameters:
```env
PORT=5001
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173

# Optional: ElevenLabs Voice Narration API Key
# If not provided, Needle will use graceful fallback narration seamlessly.
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM

RENDER_WORKFLOW_TIMEOUT_MS=15000
```

### Running Locally

In separate terminal tabs:

```bash
# Terminal 1: Start Backend API (runs on port 5001)
cd server
npm run dev

# Terminal 2: Start Frontend Client (runs on port 5173)
cd client
npm run dev

# Terminal 3 (Optional): Run Render Workflow CLI
cd workflow
npm run cli
```

Open your browser to `http://localhost:5173/` to drop the needle.

---

## 8. API Documentation

| Method | Endpoint | Description | Sample Payload / Params |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Service health & uptime status | — |
| `GET` | `/api/albums` | Filterable album catalogue | `?q=drift&genre=Ambient&mood=Dreamy` |
| `GET` | `/api/albums/:id` | Full album details & tracklist | `/api/albums/album-resonance-in-grey` |
| `GET` | `/api/artists/:id` | Artist bio & related releases | `/api/artists/artist-sora-drift` |
| `GET` | `/api/wishlist` | Retrieve listener wishlist | — |
| `POST` | `/api/wishlist` | Add / remove album from wishlist | `{"albumId": "album-resonance-in-grey"}` |
| `GET` | `/api/collection` | Retrieve purchased collection | — |
| `POST` | `/api/collection` | Simulated checkout & license creation | `{"albumId": "...", "pricePaid": 10.0, "format": "digital"}` |
| `POST` | `/api/discover` | Deterministic mood discovery | `{"mood": "Dreamy", "genre": "Ambient", "excludedAlbumIds": []}` |
| `POST` | `/api/voice/narrate` | ElevenLabs voice narration proxy | `{"albumId": "...", "mood": "Dreamy", "voiceId": "21m00Tcm4TlvDq8ikWAM"}` |
| `POST` | `/api/workflow/discover` | Render Workflows multi-stage discovery | `{"mood": "Atmospheric", "genre": "Ambient"}` |

---

## 9. Render Deployment Guide

1. Push your repository to GitHub.
2. Sign in to your [Render Dashboard](https://dashboard.render.com).
3. Click **"New +"** $\rightarrow$ **"Blueprint"**.
4. Connect the repository and select `render.yaml`.
5. Render will automatically provision:
   - `needle-api`: Web service hosting the Express server and serving client assets.
   - `needle-workflow`: Background worker for discovery pipelines.
6. In the Render Environment Variables tab, set `ELEVENLABS_API_KEY` (optional).
7. Deploy!

---

## 10. Hackathon Disclosures & Compliance

In strict accordance with competition rules, we provide full transparency regarding all mocks, data, and tools used:

1. **Simulated Payment / Checkout**: All financial checkout transactions are explicit mocks. The modal clearly discloses: *"Demo Purchase — No real payment processed. Financial transactions simulated for competition."* No payment gateway credentials or credit cards are involved.
2. **Royalty-Free Audio**: All audio preview streams are open-licensed Creative Commons recordings and Web Audio synthesizer tones. No copyrighted commercial audio is hosted or redistributed.
3. **Voice Narration (ElevenLabs)**: Voice reviews are synthesized via ElevenLabs API using standard voices (`Rachel`). When API keys are omitted or rate-limited, simulated narration text and synthetic speech previews are provided.
4. **AI Coding Assistance**: Antigravity, Google Gemini, and Cursor were used during development for design ideation, code authoring, and documentation generation.
5. **Brand Compliance**: Needle is an original independent project. No Bandcamp trademarks, copyrighted images, or proprietary assets were used.

---

## 11. Documentation & Presentation Package

All presentation materials and architectural specifications are located in the `docs/` directory:
- [System Architecture Specification](file:///Users/yuta/Desktop/Clone%20&%20Conquerers/needle/docs/ARCHITECTURE.md)
- [Hackathon Presentation Pitch Deck](file:///Users/yuta/Desktop/Clone%20&%20Conquerers/needle/docs/PRESENTATION.md)
- [90-Second Rehearsable Live Demo Script](file:///Users/yuta/Desktop/Clone%20&%20Conquerers/needle/docs/DEMO_SCRIPT.md)

---

*Needle © 2026. Built with care for independent music.*
