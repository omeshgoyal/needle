import { Router, Request, Response } from 'express';
import { store } from '../data/store';
import { isSupabaseConfigured } from '../lib/supabase';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const albumsCount = store.getAlbums().length;
  const artistsCount = store.getArtists().length;

  res.json({
    status: 'ok',
    service: 'needle-api',
    version: '1.0.0',
    supabaseConfigured: isSupabaseConfigured(),
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    stats: {
      albums: albumsCount,
      artists: artistsCount
    }
  });
});

export default router;
