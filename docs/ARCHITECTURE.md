# Needle — System Architecture & Technical Specification

> **Needle: Independent Sounds. Editorial Depth.**  
> *A high-fidelity Bandcamp reimagination featuring mood-based crate digging, ElevenLabs voice narration, and Render Workflows.*

---

## 1. Executive Summary & System Overview

**Needle** is an editorial-first digital crate digging platform built for independent artists and discerning listeners. While traditional platforms like Bandcamp rely heavily on static genre tags and manual blog curation, Needle introduces **The ONE Beat Point**: an intelligent **Mood-based Discovery Engine** augmented by **ElevenLabs voice narration** ("Needle Voice") and an asynchronous **Render Workflows** discovery pipeline.

### Architectural Philosophy
1. **Editorial Serenity**: Dark editorial visual aesthetic (`#111111` onyx, `#1C1C1C` card surface, `#F28C45` warm vinyl orange, `#F5F1EA` warm cream typography) that respects album artwork and deep listening.
2. **Reliable 5-Step Core Loop**: Discover $\rightarrow$ Explore $\rightarrow$ Listen $\rightarrow$ Save $\rightarrow$ Purchase.
3. **Credit-Conscious Voice Architecture**: SHA-256 hashed audio caching layer for ElevenLabs voice narration, preventing redundant API calls and providing graceful fallbacks.
4. **Reproducible Infrastructure**: Fullstack container/service setup declared via `render.yaml` for zero-configuration Render deployment within free-tier resource bounds.

---

## 2. High-Level System Topology

```mermaid
graph TD
    subgraph Client["Frontend Client (React + Vite + TypeScript)"]
        UI["UI Layer (Tailwind CSS)"]
        AudioCtx["Persistent Audio Context"]
        State["Client State (Wishlist & Collection)"]
        DiscoveryUI["Mood Discovery Drawer & Voice Player"]
    end

    subgraph Server["Backend API (Node.js + Express + TypeScript)"]
        Router["Express REST Router (/api)"]
        DiscEngine["Deterministic Discovery Engine"]
        VoiceService["ElevenLabs Narration Service"]
        AudioCache["SHA-256 Disk & Memory Cache"]
        CatalogueDB["In-Memory Album & Artist Catalogue"]
    end

    subgraph Workflow["Render Workflows Discovery Pipeline"]
        Pipeline["Multi-Stage Discovery Runner"]
        Stage1["1. Filter & Validate"]
        Stage2["2. Mood Vector Match"]
        Stage3["3. Genre Affinity Scoring"]
        Stage4["4. De-duplication Filter"]
        Stage5["5. Editorial Narrative Synthesis"]
    end

    subgraph External["External Cloud Services"]
        ElevenLabsAPI["ElevenLabs TTS API (Voice: Rachel)"]
        RenderPlatform["Render Cloud Platform"]
    end

    %% Client to Server
    UI -->|REST Requests| Router
    AudioCtx -->|Audio Stream| UI
    DiscoveryUI -->|POST /api/discover| Router
    DiscoveryUI -->|POST /api/voice/narrate| Router
    DiscoveryUI -->|POST /api/workflow/discover| Router

    %% Server Internal
    Router --> DiscEngine
    Router --> VoiceService
    Router --> CatalogueDB
    DiscEngine --> CatalogueDB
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

## 3. The 5-Step Core Loop Architecture

The application is structured around a complete, friction-free 5-step loop:

```mermaid
sequenceDiagram
    autonumber
    actor Listener as Listener (User)
    participant Client as Web App (Client)
    participant API as Express API (/api)
    participant Audio as Global Audio Player
    participant Store as State (LocalStorage & API)

    Note over Listener,Store: Step 1: Discover
    Listener->>Client: Browse Hero Feature & Album Grid
    Client->>API: GET /api/albums?genre=&mood=
    API-->>Client: 200 OK (Catalogue of 16 Independent Albums)
    Client-->>Listener: Render Editorial Grid with Tags & Pricing

    Note over Listener,Store: Step 2: Explore
    Listener->>Client: Click Album Card (e.g., 'Canyon Lights')
    Client->>API: GET /api/albums/:id
    API-->>Client: 200 OK (Album Details, Tracklist, Artist Bio)
    Client-->>Listener: Display Detailed Album Modal / Page

    Note over Listener,Store: Step 3: Listen
    Listener->>Client: Click 'Play Album' or Track Play Button
    Client->>Audio: Load Audio Stream (Royalty-free Preview URL)
    Audio-->>Listener: Continuous Playback with Turntable Rotation, Seekbar & Volume

    Note over Listener,Store: Step 4: Save (Wishlist)
    Listener->>Client: Click Heart Icon (Wishlist)
    Client->>Store: Optimistic Local State Update
    Client->>API: POST /api/wishlist { albumId }
    API-->>Client: 200 OK { success: true, wishlist: [...] }
    Client-->>Listener: Immediate Visual Accent (#F28C45) Toggle

    Note over Listener,Store: Step 5: Purchase & Collection
    Listener->>Client: Click 'Buy Digital Album' ($8.00+)
    Client-->>Listener: Render Simulated Checkout Modal ('Pay What You Want')
    Listener->>Client: Submit Simulated Purchase
    Client->>API: POST /api/collection { albumId, pricePaid, format: 'digital' }
    API-->>Client: 201 Created (CollectionItem with Simulated License)
    Client->>Store: Update Owned Collection State
    Client-->>Listener: Show in 'My Collection' with High-Res Download Trigger
```

---

## 4. The ONE Beat Point: Mood-Based Discovery Engine

### Concept & Algorithmic Design
Unlike Bandcamp's static tag lists or generic algorithm feeds, Needle's **Mood-Based Discovery Engine** maps the listener's immediate emotional headspace to indie soundscapes.

Listeners choose:
- **Primary Mood**: `Dreamy`, `Energetic`, `Calm`, `Melancholic`, `Focused`, or `Atmospheric`
- **Genre Affinity (Optional)**: `Ambient`, `Indie Rock`, `Electronic`, `Jazz`, `Lo-fi`, `Alternative`, `Folk`, or `Experimental`
- **Session History**: Excluded Album IDs to prevent repeated crate digging suggestions.

### Scoring Formula
$$\text{Score}(A) = w_m \cdot S_{\text{mood}}(A, M) + w_g \cdot S_{\text{genre}}(A, G) + w_u \cdot \text{Uniqueness}(A) - P_{\text{rep}}(A, H)$$

Where:
- $S_{\text{mood}}(A, M) = 1.0$ if primary mood matches, $0.6$ if secondary mood matches, $0.1$ otherwise.
- $S_{\text{genre}}(A, G) = 1.0$ if primary genre matches, $0.5$ if in secondary genres, $0.0$ if omitted.
- $P_{\text{rep}}(A, H) = \infty$ if album ID $\in H$ (Strict De-duplication).
- Weights: $w_m = 0.60, w_g = 0.30, w_u = 0.10$.

Each recommendation yields:
1. **Match Score** (Percentage from 80% to 98%).
2. **Contextual Explanation**: "Matches your Dreamy mood with shimmering guitar delays and ambient synth pads."
3. **Recommended Highlight Track**: The specific track that best embodies the selected mood.
4. **Voice Narration**: Spoken editorial introduction to the record.

---

## 5. ElevenLabs Voice Narration ("Needle Voice") Subsystem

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
1. **SHA-256 Content Hashing**: Prevents redundant ElevenLabs API consumption. When 100 users discover the same album in "Melancholic" mood, only 1 API call is ever made.
2. **Graceful Fallback Mode**: If `ELEVENLABS_API_KEY` is not supplied, rate-limited, or out of quota, the API responds with structured transcript text and a synthesized audio carrier so the frontend never crashes or shows an error dialog.
3. **Server-Side Key Isolation**: Frontend code has zero access to `ELEVENLABS_API_KEY`. Requests are routed through Express endpoint `/api/voice/narrate`.

---

## 6. Render Workflows Discovery Pipeline

The discovery engine is also exposed via **Render Workflows** (`needle/workflow/`), allowing multi-stage background execution suitable for heavy catalogue analysis and scheduled crate drops.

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

### Stage Breakdown:
- **Stage 1 (Filter Validation)**: Validates mood and genre parameters against allowable catalogue taxonomy.
- **Stage 2 (Exclusion Filtering)**: Filters out albums the listener already owns or skipped during the active session.
- **Stage 3 (Vector Scoring)**: Computes weighted affinity scores across mood vectors, tempo preferences, and sonic tags.
- **Stage 4 (Narrative Synthesis)**: Composes tailored editorial commentary explaining why this record fits the listener's headspace.
- **Stage 5 (Audio Generation / Dispatch)**: Emits payload ready for immediate playback and ElevenLabs voice narration.

---

## 7. Data Models & API Specifications

### Core Data Models
```typescript
export interface Album {
  id: string;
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
  tracks: Track[];
  tags: string[];
}

export interface Track {
  id: string;
  title: string;
  trackNumber: number;
  duration: number; // in seconds
  audioUrl: string; // royalty-free audio or synthesis audio URL
}

export interface DiscoveryResult {
  album: Album;
  matchScore: number;
  explanation: string;
  highlights: string[];
  recommendedTrack: Track;
}
```

### Key API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health status and uptime |
| `GET` | `/api/albums` | List albums with optional `q`, `genre`, and `mood` filters |
| `GET` | `/api/albums/:id` | Fetch full album details, tracklist, and editorial note |
| `GET` | `/api/artists/:id` | Fetch artist bio, location, and discography |
| `GET` | `/api/wishlist` | Retrieve listener's saved wishlist |
| `POST` | `/api/wishlist` | Toggle album in wishlist |
| `GET` | `/api/collection` | Retrieve listener's purchased albums |
| `POST` | `/api/collection` | Process simulated digital purchase ("Name Your Price") |
| `POST` | `/api/discover` | Deterministic mood & genre discovery recommendation |
| `POST` | `/api/voice/narrate` | ElevenLabs text-to-speech narration with local caching |
| `POST` | `/api/workflow/discover` | Multi-stage Render Workflow discovery pipeline execution |

---

## 8. Security & Compliance Architecture

- **No Secret Exposure**: All API keys (`ELEVENLABS_API_KEY`, Render tokens) are read solely from process environment variables on the backend. No keys are ever bundled into client JavaScript.
- **CORS Hardening**: Backend enforces strict CORS headers allowing only configured client origins.
- **Simulated Financial Transactions**: The purchase modal and collection flow explicitly state: *"Demo Purchase — No real payment processed. Supports artist simulation only."*
- **Royalty-Free Audio**: Audio tracks utilize open Creative Commons / royalty-free recordings and Web Audio synth previews to respect intellectual property.
- **Original Brand Assets**: Purely original branding, typography, color palette, and vector iconography ("Needle") with zero Bandcamp trademarks or copyrighted assets.
