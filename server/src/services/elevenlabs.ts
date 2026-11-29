import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execSync } from 'child_process';
import { Album, Mood, VoiceNarrationRequest, VoiceNarrationResponse } from '../types';
import { store } from '../data/store';

// ============================================================================
// VOICE CONFIGURATIONS & PRESETS
// ============================================================================

export interface VoiceConfig {
  id: string;
  name: string;
  description: string;
  moodMatch?: string;
  gender?: 'female' | 'male';
}

/**
 * Standard ElevenLabs high-quality voices
 */
export const RACHEL_VOICE_ID = '21m00Tcm4TlvDq8ikWAM'; // Calm, articulate, editorial narrator
export const ADAM_VOICE_ID = 'pNInz6obpgDQGcFmaJgB';   // Deep, warm narrator
export const BELLA_VOICE_ID = 'EXAVITQu4vr4xnSDxMaL';  // Soft, expressive
export const ANTONI_VOICE_ID = 'ErXwobaYiN019PkySvjV'; // Reflective, pensive
export const DOMI_VOICE_ID = 'AZnzlk1XvdvUeBnXmlld';   // Strong, vibrant

export const DEFAULT_VOICE_ID = process.env.ELEVENLABS_VOICE_ID || RACHEL_VOICE_ID;

export const AVAILABLE_VOICES: VoiceConfig[] = [
  {
    id: RACHEL_VOICE_ID,
    name: 'Rachel',
    description: 'Calm, intimate, and articulate — the signature Needle editorial voice.',
    moodMatch: 'Calm, Dreamy, Atmospheric',
    gender: 'female'
  },
  {
    id: ADAM_VOICE_ID,
    name: 'Adam',
    description: 'Deep, warm, and resonant — ideal for focused and energetic retrospectives.',
    moodMatch: 'Focused, Energetic',
    gender: 'male'
  },
  {
    id: BELLA_VOICE_ID,
    name: 'Bella',
    description: 'Soft, ethereal, and emotive — tailored for ambient soundscapes.',
    moodMatch: 'Dreamy, Atmospheric',
    gender: 'female'
  },
  {
    id: ANTONI_VOICE_ID,
    name: 'Antoni',
    description: 'Gentle, contemplative, and nuanced — suited for melancholic and acoustic releases.',
    moodMatch: 'Melancholic',
    gender: 'male'
  },
  {
    id: DOMI_VOICE_ID,
    name: 'Domi',
    description: 'Energetic, confident, and rhythmic — perfect for bold electronic and indie cuts.',
    moodMatch: 'Energetic',
    gender: 'female'
  }
];

export const MOOD_VOICE_MAP: Record<Mood, VoiceConfig> = {
  Dreamy: AVAILABLE_VOICES[2],       // Bella
  Calm: AVAILABLE_VOICES[0],         // Rachel
  Atmospheric: AVAILABLE_VOICES[0],  // Rachel
  Focused: AVAILABLE_VOICES[1],      // Adam
  Energetic: AVAILABLE_VOICES[4],    // Domi
  Melancholic: AVAILABLE_VOICES[3],  // Antoni
};

// ============================================================================
// AUDIO CACHING SYSTEM (DISK & MEMORY)
// ============================================================================

interface CacheEntry {
  buffer: Buffer;
  contentType: string;
  isSimulated: boolean;
  durationEstimateSeconds: number;
  narrationText: string;
  voiceId: string;
  createdAt: number;
}

const memoryCache = new Map<string, CacheEntry>();

// Cache directory on disk
const CACHE_DIR = process.env.AUDIO_CACHE_DIR || path.resolve(__dirname, '../../.cache/audio');

function ensureCacheDir(): boolean {
  try {
    if (!fs.existsSync(CACHE_DIR)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
    }
    return true;
  } catch (err) {
    console.warn(`[Needle ElevenLabs] Could not create cache directory at ${CACHE_DIR}:`, err);
    return false;
  }
}

/**
 * Generate deterministic hash for narration text + voice ID
 */
export function getAudioCacheKey(text: string, voiceId: string): string {
  const normalized = `${voiceId.trim()}::${text.trim().toLowerCase()}`;
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

/**
 * Read from memory or disk cache
 */
function readFromCache(cacheKey: string): CacheEntry | null {
  // 1. Check in-memory cache
  const inMemory = memoryCache.get(cacheKey);
  if (inMemory) {
    return inMemory;
  }

  // 2. Check disk cache
  if (!ensureCacheDir()) return null;

  try {
    const metaPath = path.join(CACHE_DIR, `${cacheKey}.meta.json`);
    const binPath = path.join(CACHE_DIR, `${cacheKey}.bin`);

    if (fs.existsSync(metaPath) && fs.existsSync(binPath)) {
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      const buffer = fs.readFileSync(binPath);

      const entry: CacheEntry = {
        buffer,
        contentType: meta.contentType || 'audio/mpeg',
        isSimulated: Boolean(meta.isSimulated),
        durationEstimateSeconds: meta.durationEstimateSeconds || 4,
        narrationText: meta.narrationText || '',
        voiceId: meta.voiceId || DEFAULT_VOICE_ID,
        createdAt: meta.createdAt || Date.now()
      };

      // Store in memory for next lookup
      memoryCache.set(cacheKey, entry);
      return entry;
    }
  } catch (err) {
    console.warn(`[Needle ElevenLabs] Error reading disk cache for ${cacheKey}:`, err);
  }

  return null;
}

/**
 * Save audio to memory and disk cache
 */
function saveToCache(cacheKey: string, entry: CacheEntry): void {
  // Store in memory
  memoryCache.set(cacheKey, entry);

  // Store on disk
  if (!ensureCacheDir()) return;

  try {
    const metaPath = path.join(CACHE_DIR, `${cacheKey}.meta.json`);
    const binPath = path.join(CACHE_DIR, `${cacheKey}.bin`);

    const meta = {
      cacheKey,
      voiceId: entry.voiceId,
      contentType: entry.contentType,
      isSimulated: entry.isSimulated,
      durationEstimateSeconds: entry.durationEstimateSeconds,
      narrationText: entry.narrationText,
      createdAt: entry.createdAt
    };

    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf8');
    fs.writeFileSync(binPath, entry.buffer);
  } catch (err) {
    console.warn(`[Needle ElevenLabs] Error writing disk cache for ${cacheKey}:`, err);
  }
}

/**
 * Cache statistics for monitoring and debugging
 */
export function getAudioCacheStats(): { memoryCount: number; diskCount: number; cacheDir: string } {
  let diskCount = 0;
  if (ensureCacheDir()) {
    try {
      const files = fs.readdirSync(CACHE_DIR);
      diskCount = files.filter((f) => f.endsWith('.meta.json')).length;
    } catch {
      diskCount = 0;
    }
  }
  return {
    memoryCount: memoryCache.size,
    diskCount,
    cacheDir: CACHE_DIR
  };
}

/**
 * Clear cached audio entries
 */
export function clearAudioCache(): { clearedCount: number; memoryEntriesCleared: number } {
  const memoryEntriesCleared = memoryCache.size;
  memoryCache.clear();

  let clearedCount = 0;
  if (ensureCacheDir()) {
    try {
      const files = fs.readdirSync(CACHE_DIR);
      for (const file of files) {
        if (file.endsWith('.meta.json') || file.endsWith('.bin')) {
          fs.unlinkSync(path.join(CACHE_DIR, file));
          clearedCount++;
        }
      }
    } catch (err) {
      console.warn('[Needle ElevenLabs] Failed to clear disk cache files:', err);
    }
  }

  return { clearedCount, memoryEntriesCleared };
}

// ============================================================================
// AUDIO SYNTHESIS FALLBACK ENGINES
// ============================================================================

/**
 * Synthesizes a valid 16-bit 44.1kHz PCM mono WAV buffer in pure JavaScript/TypeScript.
 * Generates an ambient harmonic chord adapted to the selected mood, with soft vinyl warmth
 * and an organic acoustic envelope. Zero external binary dependencies; runs anywhere (Node, Linux, Render, Mac).
 */
export function synthesizePureJsAudio(durationSeconds: number = 4.0, mood?: Mood): Buffer {
  const sampleRate = 44100;
  const numSamples = Math.floor(sampleRate * Math.max(2.5, Math.min(8.0, durationSeconds)));
  const buffer = Buffer.alloc(44 + numSamples * 2);

  // 1. RIFF Header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);

  // 2. Format Chunk
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);            // Subchunk1Size (16 for PCM)
  buffer.writeUInt16LE(1, 20);             // AudioFormat (1 = PCM)
  buffer.writeUInt16LE(1, 22);             // NumChannels (1 = Mono)
  buffer.writeUInt32LE(sampleRate, 24);    // SampleRate (44100)
  buffer.writeUInt32LE(sampleRate * 2, 28); // ByteRate (SampleRate * NumChannels * BitsPerSample/8)
  buffer.writeUInt16LE(2, 32);             // BlockAlign (NumChannels * BitsPerSample/8)
  buffer.writeUInt16LE(16, 34);            // BitsPerSample (16-bit)

  // 3. Data Chunk
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  // Harmonies tuned by mood
  let chords: number[];
  let tremoloFreq = 1.2;

  switch (mood) {
    case 'Dreamy':
      chords = [130.81, 196.00, 246.94, 329.63, 392.00, 493.88]; // C maj9
      tremoloFreq = 0.8;
      break;
    case 'Calm':
      chords = [110.00, 164.81, 220.00, 277.18, 329.63]; // A maj7
      tremoloFreq = 0.6;
      break;
    case 'Atmospheric':
      chords = [146.83, 220.00, 293.66, 370.00, 440.00, 587.33]; // D sus2/maj7
      tremoloFreq = 1.0;
      break;
    case 'Focused':
      chords = [174.61, 261.63, 349.23, 440.00, 523.25]; // F add9
      tremoloFreq = 1.5;
      break;
    case 'Energetic':
      chords = [196.00, 293.66, 392.00, 493.88, 587.33]; // G maj triad + octaves
      tremoloFreq = 2.4;
      break;
    case 'Melancholic':
      chords = [110.00, 164.81, 196.00, 261.63, 329.63]; // A min7
      tremoloFreq = 0.9;
      break;
    default:
      chords = [130.81, 196.00, 261.63, 329.63, 392.00, 493.88]; // C maj9
      tremoloFreq = 1.0;
      break;
  }

  // Synthesize samples with envelope and warm tape saturation
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const progress = i / numSamples;

    // Smooth envelope: gentle 0.3s attack, steady sustain, 1.2s release
    let env = 1.0;
    if (t < 0.35) {
      env = t / 0.35;
    } else if (progress > 0.65) {
      env = Math.max(0, 1.0 - (progress - 0.65) / 0.35);
    }

    // Subtle tremolo / tape chorusing
    const lfo = 0.88 + 0.12 * Math.sin(2 * Math.PI * tremoloFreq * t);

    // Sum harmonic oscillators
    let sample = 0;
    for (let c = 0; c < chords.length; c++) {
      const freq = chords[c];
      const weight = 1.0 / (c * 0.7 + 1.0);
      sample += Math.sin(2 * Math.PI * freq * t) * weight;
    }

    // Gentle vinyl noise / analog tape warmth
    const noise = (Math.random() - 0.5) * 0.02;

    // Soft clip and scale to 16-bit integer range
    const audioVal = (sample * 0.35 * lfo + noise) * env * 16500;
    const clamped = Math.max(-32767, Math.min(32767, Math.floor(audioVal)));
    buffer.writeInt16LE(clamped, 44 + i * 2);
  }

  return buffer;
}

/**
 * macOS `say` voice synthesis (available in local dev on Darwin)
 */
function tryMacOsSaySynthesis(text: string): Buffer | null {
  if (process.platform !== 'darwin') return null;

  try {
    const cleanText = text
      .replace(/["`$\\]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleanText) return null;

    const tmpPath = path.join(
      '/tmp',
      `needle_say_${Date.now()}_${Math.random().toString(36).substring(2, 6)}.wav`
    );

    execSync(
      `say -v "Samantha" -r 175 -o "${tmpPath}" --data-format=LEI16@44100 "${cleanText}"`,
      { stdio: 'ignore', timeout: 4500 }
    );

    if (fs.existsSync(tmpPath)) {
      const buffer = fs.readFileSync(tmpPath);
      try {
        fs.unlinkSync(tmpPath);
      } catch {
        // cleanup failure ignored
      }
      return buffer;
    }
  } catch {
    // Falls through to pure JS synthesis
  }

  return null;
}

/**
 * Generate fallback audio when ElevenLabs is unavailable or unconfigured
 */
export async function synthesizeFallbackAudio(
  text: string,
  mood?: Mood
): Promise<{ buffer: Buffer; contentType: string; durationEstimateSeconds: number }> {
  // Estimated duration in seconds based on word count (~2.5 words per sec)
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const estimatedSeconds = Math.max(3, Math.min(12, Math.ceil(wordCount / 2.5)));

  // 1. Try macOS `say` for local dev voice output
  const macBuffer = tryMacOsSaySynthesis(text);
  if (macBuffer && macBuffer.length > 1000) {
    const actualSeconds = Math.round(macBuffer.length / (44100 * 2));
    return {
      buffer: macBuffer,
      contentType: 'audio/wav',
      durationEstimateSeconds: Math.max(actualSeconds, 3)
    };
  }

  // 2. Pure JS harmonic synthesizer (guaranteed zero-dependency fallback for Render/Linux/macOS)
  const synthBuffer = synthesizePureJsAudio(estimatedSeconds, mood);
  return {
    buffer: synthBuffer,
    contentType: 'audio/wav',
    durationEstimateSeconds: estimatedSeconds
  };
}

// ============================================================================
// ELEVENLABS OFFICIAL REST API CLIENT
// ============================================================================

/**
 * Check if ELEVENLABS_API_KEY is configured
 */
export function isElevenLabsConfigured(): boolean {
  const key = process.env.ELEVENLABS_API_KEY;
  return Boolean(key && key.trim().length > 0);
}

/**
 * Call ElevenLabs Text-to-Speech REST API
 */
async function callElevenLabsApi(
  text: string,
  voiceId: string = DEFAULT_VOICE_ID
): Promise<Buffer> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error('ELEVENLABS_API_KEY environment variable is missing.');
  }

  const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(
    voiceId
  )}?output_format=mp3_44100_128`;

  const requestBody = {
    text: text.trim(),
    model_id: 'eleven_multilingual_v2',
    voice_settings: {
      stability: 0.5,
      similarity_boost: 0.75,
      style: 0.0,
      use_speaker_boost: true
    }
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Accept': 'audio/mpeg',
      'Content-Type': 'application/json',
      'xi-api-key': apiKey.trim()
    },
    body: JSON.stringify(requestBody),
    signal: AbortSignal.timeout(9000)
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(
      `ElevenLabs API returned status ${response.status}: ${errorText}`
    );
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

// ============================================================================
// EDITORIAL NARRATION SCRIPT BUILDERS
// ============================================================================

/**
 * Generate rich Bandcamp Daily / vinyl DJ style editorial narration for an album
 */
export function generateAlbumNarrationText(album: Partial<Album>, mood?: Mood): string {
  const title = album.title || 'Untitled Release';
  const artist = album.artistName || 'Featured Artist';
  const genre = album.genre || 'Independent Music';
  const moods = album.moods && album.moods.length > 0 ? album.moods.join(' and ') : mood || 'Introspective';
  const editorial = album.editorialNote || album.description || `An immersive exploration in contemporary ${genre}.`;

  return `Now spinning on Needle: "${title}" by ${artist}. Tagged under ${genre} with a ${moods.toLowerCase()} resonance. ${editorial} Listen closely to the layers.`;
}

/**
 * Generate narration script for the ONE Beat Point: Mood Discovery match explanation
 */
export function generateMoodDiscoveryNarrationText(
  mood: Mood,
  album: Partial<Album>,
  matchExplanation?: string
): string {
  const title = album.title || 'Selected Album';
  const artist = album.artistName || 'Independent Artist';
  const reason = matchExplanation || `Its atmospheric layers and tempo mirror the natural cadence of a ${mood.toLowerCase()} mindset.`;

  return `Needle Curator Recommendation. For your ${mood.toLowerCase()} mood, we selected "${title}" by ${artist}. Why it fits: ${reason} Press play on track one to immerse yourself.`;
}

// ============================================================================
// MAIN SERVICE EXPORTS
// ============================================================================

export interface NarrationOptions {
  voiceId?: string;
  mood?: Mood;
  albumId?: string;
}

/**
 * Get direct narration audio buffer (for streaming responses or file download)
 */
export async function getNarrationAudioBuffer(
  text: string,
  options: NarrationOptions = {}
): Promise<{
  buffer: Buffer;
  contentType: string;
  isFromCache: boolean;
  isSimulated: boolean;
  durationEstimateSeconds: number;
  voiceId: string;
}> {
  const voiceId =
    options.voiceId ||
    (options.mood && MOOD_VOICE_MAP[options.mood]?.id) ||
    DEFAULT_VOICE_ID;

  const cacheKey = getAudioCacheKey(text, voiceId);

  // 1. Check local audio cache (strict credit conservation)
  const cached = readFromCache(cacheKey);
  if (cached) {
    return {
      buffer: cached.buffer,
      contentType: cached.contentType,
      isFromCache: true,
      isSimulated: cached.isSimulated,
      durationEstimateSeconds: cached.durationEstimateSeconds,
      voiceId
    };
  }

  // 2. Attempt ElevenLabs official API if key is present
  if (isElevenLabsConfigured()) {
    try {
      const buffer = await callElevenLabsApi(text, voiceId);
      const wordCount = text.split(/\s+/).filter(Boolean).length;
      const durationEstimateSeconds = Math.max(3, Math.ceil(wordCount / 2.5));

      const entry: CacheEntry = {
        buffer,
        contentType: 'audio/mpeg',
        isSimulated: false,
        durationEstimateSeconds,
        narrationText: text,
        voiceId,
        createdAt: Date.now()
      };

      saveToCache(cacheKey, entry);

      return {
        buffer,
        contentType: 'audio/mpeg',
        isFromCache: false,
        isSimulated: false,
        durationEstimateSeconds,
        voiceId
      };
    } catch (apiError: any) {
      console.warn(
        `[Needle ElevenLabs] API request failed (${apiError?.message || apiError}). Gracefully activating fallback synthesizer.`
      );
    }
  } else {
    // API key not configured; intentional clean fallback
    // console.log('[Needle ElevenLabs] ELEVENLABS_API_KEY is not set. Using local audio synthesis fallback.');
  }

  // 3. Fallback synthesizer (graceful offline / mock / quota mitigation)
  const fallback = await synthesizeFallbackAudio(text, options.mood);
  const entry: CacheEntry = {
    buffer: fallback.buffer,
    contentType: fallback.contentType,
    isSimulated: true,
    durationEstimateSeconds: fallback.durationEstimateSeconds,
    narrationText: text,
    voiceId,
    createdAt: Date.now()
  };

  saveToCache(cacheKey, entry);

  return {
    buffer: fallback.buffer,
    contentType: fallback.contentType,
    isFromCache: false,
    isSimulated: true,
    durationEstimateSeconds: fallback.durationEstimateSeconds,
    voiceId
  };
}

/**
 * Generate Voice Narration satisfying `VoiceNarrationRequest` -> `VoiceNarrationResponse`.
 * Returns base64 encoded audio with content type and transcript for frontend playback.
 */
export async function generateNarration(
  request: VoiceNarrationRequest = {}
): Promise<VoiceNarrationResponse> {
  // Resolve voice ID
  const voiceId =
    request.voiceId ||
    (request.mood && MOOD_VOICE_MAP[request.mood]?.id) ||
    DEFAULT_VOICE_ID;

  // Resolve narration script text
  let narrationText = request.text?.trim() || '';

  if (!narrationText && request.albumId) {
    const album = store.getAlbumById(request.albumId);
    if (album) {
      narrationText = generateAlbumNarrationText(album, request.mood);
    }
  }

  if (!narrationText) {
    narrationText = request.mood
      ? `Welcome to Needle. Curating selections to match your ${request.mood.toLowerCase()} mood. Press play to immerse yourself.`
      : 'Welcome to Needle — the editorial independent music platform where every record tells a story.';
  }

  // Fetch or synthesize audio buffer
  const { buffer, contentType, isSimulated, durationEstimateSeconds } =
    await getNarrationAudioBuffer(narrationText, {
      voiceId,
      mood: request.mood,
      albumId: request.albumId
    });

  const audioBase64 = buffer.toString('base64');

  return {
    audioBase64,
    audioContentType: contentType,
    narrationText,
    voiceId,
    isSimulated,
    durationEstimateSeconds
  };
}

/**
 * List available voices
 */
export function getAvailableVoices(): VoiceConfig[] {
  return AVAILABLE_VOICES;
}
