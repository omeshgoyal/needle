import { Router, Request, Response } from 'express';
import {
  generateNarration,
  getNarrationAudioBuffer,
  getAvailableVoices,
  getAudioCacheStats,
  isElevenLabsConfigured
} from '../services/elevenlabs';
import { VoiceNarrationRequest, Mood } from '../types';

const router = Router();

// POST /api/voice/narrate
router.post('/narrate', async (req: Request, res: Response) => {
  try {
    const { text, albumId, voiceId, mood } = req.body;

    const request: VoiceNarrationRequest = {
      text: typeof text === 'string' ? text : undefined,
      albumId: typeof albumId === 'string' ? albumId : undefined,
      voiceId: typeof voiceId === 'string' ? voiceId : undefined,
      mood: typeof mood === 'string' ? (mood as Mood) : undefined
    };

    const narration = await generateNarration(request);

    res.json({
      success: true,
      data: narration
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to generate voice narration'
    });
  }
});

// GET /api/voice/stream (Direct audio stream/buffer endpoint)
router.get('/stream', async (req: Request, res: Response) => {
  try {
    const text = typeof req.query.text === 'string' ? req.query.text : 'Welcome to Needle.';
    const voiceId = typeof req.query.voiceId === 'string' ? req.query.voiceId : undefined;
    const mood = typeof req.query.mood === 'string' ? (req.query.mood as Mood) : undefined;

    const { buffer, contentType, isSimulated, isFromCache } = await getNarrationAudioBuffer(text, {
      voiceId,
      mood
    });

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', buffer.length);
    res.setHeader('X-Narration-Simulated', String(isSimulated));
    res.setHeader('X-Narration-Cached', String(isFromCache));
    res.send(buffer);
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to stream voice audio'
    });
  }
});

// GET /api/voice/voices (List curated voices)
router.get('/voices', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: getAvailableVoices()
  });
});

// GET /api/voice/status (check ElevenLabs configuration status and cache)
router.get('/status', (_req: Request, res: Response) => {
  const apiKeyConfigured = isElevenLabsConfigured();
  const cacheStats = getAudioCacheStats();

  res.json({
    success: true,
    elevenLabsConfigured: apiKeyConfigured,
    defaultVoice: 'Rachel (21m00Tcm4TlvDq8ikWAM)',
    provider: apiKeyConfigured ? 'ElevenLabs Official API' : 'Curator Fallback Synthesizer',
    cache: cacheStats
  });
});

export default router;
