# Needle Design System: Editorial Dark & Vinyl Culture

> **Direct-to-Artist Independent Music Platform**  
> *Aesthetic: Editorial Vinyl Culture, Deep Onyx Canvas (#111111), Tactile Card Surfaces (#1C1C1C), Warm Ember Orange Accent (#F28C45), Cream Editorial Typography (#F5F1EA).*

---

## 1. Aesthetic Foundations & Brand Essence

Needle reimagines the tactile warmth of crate-digging in a brick-and-mortar record store for the modern web. In contrast to algorithmic, corporate streaming services, Needle treats music as an artifact of craft and connection between listener and artist.

### The 5 Visual Principles
1. **The Tactile Vinyl Surface**: Deep dark layers (`#111111` canvas, `#181818` crate, `#1C1C1C` jacket) create tangible physical depth.
2. **The Ember Needle Point**: A glowing warm orange (`#F28C45`) symbolizes the turntable stylus resting in the vinyl groove.
3. **Editorial Typography**: Pairing classical high-contrast serif headlines (`Newsreader`) with precision sans-serif metadata (`Inter`) and technical monospaced numbers (`JetBrains Mono`).
4. **Physicality in Motion**: Smooth turntable spin rates (16s vinyl loop), tactile slider feedback, subtle sleeve hover offsets.
5. **Transparency & Artist Equity**: Prominent pricing, direct support disclosures, and format details honoring the creator.

---

## 2. Color Palette & Semantic Tokens

| Role | Token / CSS Var | Hex / Value | Usage |
|------|-----------------|-------------|-------|
| Canvas | `--needle-bg` | `#111111` | Root page background |
| Card Surface | `--needle-surface` | `#1C1C1C` | Album cards, modular sections |
| Deep Surface | `--needle-card` | `#181818` | Inner wells, tracklist backgrounds |
| Surface Hover | `--needle-surface-hover` | `#252525` | Interactive hover state for cards & list items |
| Modal Surface | `--needle-modal` | `#1A1A1A` | Dialog popups, dropdown drawers |
| Primary Accent | `--needle-accent` | `#F28C45` | Primary buttons, active tabs, play indicator |
| Accent Hover | `--needle-accent-hover` | `#E07B34` | Hover state for accent buttons |
| Accent Glow | `--needle-accent-glow` | `rgba(242, 140, 69, 0.35)` | Box shadows for focused actions |
| Text Primary | `--needle-text-primary` | `#F5F1EA` | Headlines, album titles, body text |
| Text Secondary| `--needle-text-secondary`| `#D0CBC3` | Track titles, artist bios |
| Text Muted | `--needle-text-muted` | `#A5A5A5` | Meta labels, timestamps, genres |
| Text Subtle | `--needle-text-subtle` | `#6B6B6B` | Watermarks, track durations, disabled |
| Subtle Border| `--needle-border-subtle`| `#222222` | Card outlines, dividers |
| Default Border| `--needle-border` | `#2C2C2C` | Input borders, separator lines |

---

## 3. The 6 Signature Discovery Moods

Needle's optional **Mood Discovery** feature connects listeners through psychological mood resonance:

| Mood | Color Token | Hex | Psychological Resonance |
|------|-------------|-----|-------------------------|
| **Dreamy** | `moods.Dreamy` | `#B794F4` | Ethereal reverb, floating textures, surreal nostalgia |
| **Energetic** | `moods.Energetic`| `#F6AD55` | Driving percussion, forward momentum, high pulse |
| **Calm** | `moods.Calm` | `#68D391` | Acoustic warmth, slow ambient tides, meditative silence |
| **Melancholic**| `moods.Melancholic`| `#63B3ED`| Minor keys, reflective tape hiss, bittersweet yearning |
| **Focused** | `moods.Focused` | `#4FD1C5` | Hypnotic modular pulses, deep rhythmic flow, clarity |
| **Atmospheric**| `moods.Atmospheric`|`#FC8181`| Cinematic soundscapes, field recordings, drone weight |

---

## 4. Typography Scale

- **Display Headline (Hero / Featured Album)**: `font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-[#F5F1EA]`
- **Section Heading (Editorial Curations)**: `font-serif text-2xl sm:text-3xl font-semibold text-[#F5F1EA]`
- **Album Title**: `font-serif text-lg font-semibold text-[#F5F1EA]`
- **Artist Name**: `font-sans text-xs font-semibold uppercase tracking-wider text-[#A5A5A5]`
- **Body & Liner Notes**: `font-sans text-sm leading-relaxed text-[#D0CBC3]`
- **Audio Scrubber & Pricing**: `font-mono text-xs font-medium text-[#F5F1EA]`

---

## 5. Micro-Interactions & Audio Feedback

1. **Turntable Vinyl Peek**:
   - On album card hover, the vinyl disc slides out 24px horizontally (`transition-transform duration-300 ease-out`).
2. **Glowing Play Trigger**:
   - Play buttons exhibit a soft warm orange halo (`shadow-[0_0_20px_rgba(242,140,69,0.4)]`).
3. **Live EQ Waveform**:
   - 5 staggered bars bounce rhythmically while audio plays, flattening smoothly when paused.
4. **ElevenLabs Voice Narration**:
   - A sparkling acoustic badge reveals real-time audio explanation with synchronized transcript display.
