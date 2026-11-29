# Needle Component Design Specifications

This document outlines the visual structure, layout tokens, state machines, and UX guidelines for Needle's core component library.

---

## 1. Album Card (`AlbumCard`)

### Purpose
The primary browse unit of the platform. Emulates a tactile physical vinyl sleeve in a record store crate, balancing rich imagery with quick audio auditioning.

### Anatomy
- **Sleeve Container**: Square 1:1 aspect ratio (`aspect-square`), rounded-lg (8px), background `#181818`, border `#2C2C2C`.
- **Vinyl Disc Peek**: When hovered, a black vinyl record with groove reflections slides out 24px from behind the jacket.
- **Artwork**: High-resolution cover art with subtle inner vignette shadow.
- **Play Action Trigger**: Centered circular button (`w-12 h-12 bg-[#F28C45] text-black shadow-lg hover:scale-105 active:scale-95 transition-all`).
- **Wishlist Toggle**: Top-right floating glass pill with heart icon (`bg-black/60 backdrop-blur-md hover:bg-black/80`).
- **Meta Block**:
  - Artist Name: `text-xs font-semibold uppercase tracking-wider text-[#A5A5A5] truncate`
  - Album Title: `font-serif text-base font-semibold text-[#F5F1EA] group-hover:text-[#F28C45] transition-colors truncate`
  - Bottom Row: Price tag (`text-xs font-mono font-medium text-[#F5F1EA] bg-[#222222] px-2 py-0.5 rounded`), Genre chip (`text-[11px] text-[#A5A5A5]`), Primary Mood dot (`w-2 h-2 rounded-full`).

### States
- **Default**: Clean jacket with subtle border.
- **Hover**: Vinyl slides right, shadow deepens to `var(--shadow-card-hover)`, play button fades in (`opacity-100`).
- **Playing**: Play button displays pause icon or waveform bars, pulse border in `#F28C45`.

---

## 2. Track Player Bar (`PlayerBar`)

### Purpose
The persistent bottom audio anchor. Keeps music uninterrupted while fans browse, read liner notes, or use the Mood Discovery engine.

### Anatomy
- **Container**: Fixed `bottom-0 left-0 right-0 h-[84px] bg-[#141414]/95 backdrop-blur-md border-t border-[#262626] z-50 px-4 md:px-8 flex items-center justify-between`.
- **Left Column (Now Playing)**:
  - Mini cover art (`w-12 h-12 rounded-md object-cover border border-[#2C2C2C]`).
  - Track & Artist info (`truncate max-w-[180px] sm:max-w-[240px]`).
  - Wishlist Heart quick button.
- **Center Column (Playback & Scrubber)**:
  - Transport Controls: Shuffle, Previous, Play/Pause (`w-10 h-10 rounded-full bg-[#F28C45] text-black hover:bg-[#FF9E5C] flex items-center justify-center shadow-[0_0_15px_rgba(242,140,69,0.4)]`), Next, Repeat.
  - Progress Slider: Current timestamp (`font-mono text-xs text-[#A5A5A5]`), range input styled with `.needle-slider`, total track duration.
- **Right Column (Audio Insights & Utility)**:
  - EQ Visualizer: 5 animated warm orange bars responding to `isPlaying`.
  - "Hear why this fits" shortcut button (ElevenLabs voice narrator trigger).
  - Volume control with mute toggle icon and hover slider.

---

## 3. Mood Discovery Drawer / Section (`MoodDiscovery`)

### Purpose
The **ONE Beat Point** of Needle. An interactive, editorial music discovery engine pairing listener psychological states with compatible independent music.

### Anatomy
- **Header**: Editorial headline: *"How do you want to feel right now?"* with subtitle explaining the deterministic curation algorithm.
- **Mood Pill Carousel/Grid**:
  - 6 Signature Moods:
    1. **Dreamy** (Purple `#B794F4` | Ethereal reverb, floating textures)
    2. **Energetic** (Amber `#F6AD55` | Driving rhythms, high pulse)
    3. **Calm** (Sage `#68D391` | Gentle acoustic warmth, slow tides)
    4. **Melancholic** (Sky `#63B3ED` | Reflective tape warmth, minor keys)
    5. **Focused** (Teal `#4FD1C5` | Hypnotic modular loops, deep groove)
    6. **Atmospheric** (Rose `#FC8181` | Cinematic drone, field recordings)
  - Interactive tactile toggle: active pills glow with their corresponding theme color and border.
- **Genre Filter Chips**: Horizontal scroll of secondary genre tags (Ambient, Indie Rock, Electronic, Jazz, Lo-fi, Alternative, Folk, Experimental).
- **Curation Trigger Action**:
  - Big primary CTA: *"Discover Sounds"* (`bg-[#F28C45] text-black font-semibold px-6 py-3 rounded-full hover:bg-[#FF9E5C] transition-all shadow-[0_0_25px_rgba(242,140,69,0.35)]`).
- **Recommendation Showcase**:
  - Match Score Pill: e.g., *"98% Match for Dreamy Ambient"*.
  - Album feature spotlight with large cover and audio preview.
  - Curated Rationale Box: *"Why this fits your mood"* with editorial rationale breakdown.
  - **ElevenLabs Voice Narration Bar**:
    - Trigger: *"Hear why this album fits"* button with audio sparkle icon.
    - Status: Waveform indicator, playing status, and expandable live speech transcript box.

---

## 4. Wishlist (`WishlistView`)

### Purpose
Fan intent capture and saved crate. Bandcamp fans use wishlists as personal record collection aspirational lists.

### Anatomy
- **Header**: *"Your Saved Crate"* with count badge.
- **List / Compact Grid Layout**:
  - Saved items with date added.
  - Quick-audition button (play sample without leaving view).
  - One-click purchase action opening checkout modal.
  - Remove from wishlist toggle.
- **Empty State**:
  - Stylus needle dropping icon illustration.
  - Headline: *"Your crate is waiting for sound"*.
  - CTA button: *"Start Exploring Crate"*.

---

## 5. Checkout Modal (`CheckoutModal`)

### Purpose
Direct-to-artist simulated purchase flow demonstrating Bandcamp's famous equitable commerce model.

### Anatomy
- **Modal Backdrop**: `fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4`.
- **Dialog Box**: `max-w-lg w-full bg-[#1A1A1A] border border-[#2C2C2C] rounded-2xl p-6 sm:p-8 shadow-2xl`.
- **Hackathon Compliance Notice**:
  - Banner: *"Demo Purchase - No real payment processed. Simulated checkout supporting independent artists."* (`bg-[#F28C45]/10 border border-[#F28C45]/30 text-[#FDBA74] text-xs px-3 py-2 rounded-lg flex items-center gap-2`).
- **Format Selector Tabs**:
  - Digital Download (FLAC / MP3 320kbps) - `$9.99`
  - Limited 12" Vinyl Record (Heavyweight 180g) - `$28.00`
  - Cassette Tape (Hand-numbered) - `$14.00`
- **"Name Your Price" Fan Bonus**:
  - Input field allowing fans to enter any amount equal or greater than base price.
  - Helper note: *"100% of fan contributions directly reach the artist."*
- **Buyer Information**: Email address input for simulated receipt delivery.
- **CTA**: *"Complete Demo Purchase"* (`bg-[#F28C45] text-black font-semibold py-3.5 rounded-xl w-full hover:bg-[#FF9E5C] transition-colors`).
- **Success State**:
  - Confetti / vinyl disc animation.
  - *"Album added to your collection!"*
  - Simulated *"Download FLAC Files"* button.

---

## 6. Collection Grid (`CollectionGrid`)

### Purpose
The listener's personal digital record collection. Demonstrates long-term fan ownership vs. temporary streaming rental.

### Anatomy
- **Header**: *"My Collection"* showing total vinyls owned and total fan support contributed.
- **Grid View**:
  - Highlighting album art with physical format badge in top-left ("VINYL", "DIGITAL", "CASSETTE").
  - Date acquired.
  - Instant full-length playback button.
  - Simulated download action button (FLAC / WAV / MP3).
- **Empty State**:
  - Vinyl disc illustration with prompt to support first artist.
