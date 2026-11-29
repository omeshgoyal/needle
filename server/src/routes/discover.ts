import { Router, Request, Response } from 'express';
import { getDiscoveryRecommendations } from '../services/recommendation';
import { DiscoveryRequest, Genre, Mood } from '../types';

const router = Router();

const VALID_MOODS: Mood[] = [
  'Dreamy',
  'Energetic',
  'Calm',
  'Melancholic',
  'Focused',
  'Atmospheric'
];

const VALID_GENRES: Genre[] = [
  'Ambient',
  'Indie Rock',
  'Electronic',
  'Jazz',
  'Lo-fi',
  'Alternative',
  'Folk',
  'Experimental'
];

// POST /api/discover
router.post('/', (req: Request, res: Response) => {
  try {
    const { mood, genre, excludedAlbumIds, tempoPreference, prompt } = req.body;

    const request: DiscoveryRequest = {
      mood: VALID_MOODS.includes(mood) ? mood : undefined,
      genre: VALID_GENRES.includes(genre) ? genre : undefined,
      excludedAlbumIds: Array.isArray(excludedAlbumIds) ? excludedAlbumIds : [],
      tempoPreference: ['slow', 'medium', 'fast'].includes(tempoPreference)
        ? tempoPreference
        : undefined,
      prompt: typeof prompt === 'string' ? prompt : undefined
    };

    const recommendations = getDiscoveryRecommendations(request);

    if (recommendations.length === 0) {
      return res.json({
        success: true,
        message: 'All matching albums have already been discovered.',
        count: 0,
        primaryRecommendation: null,
        data: []
      });
    }

    const primary = recommendations[0];
    const alternates = recommendations.slice(1, 5);

    res.json({
      success: true,
      query: {
        mood: request.mood || 'Any',
        genre: request.genre || 'Any',
        excludedCount: request.excludedAlbumIds?.length || 0
      },
      count: recommendations.length,
      primaryRecommendation: primary,
      alternates,
      recommendations,
      data: recommendations
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to generate discovery recommendations'
    });
  }
});

export default router;
