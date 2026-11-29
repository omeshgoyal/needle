import { Router, Request, Response } from 'express';
import { store } from '../data/store';

const router = Router();

// GET /api/albums?query=...&genre=...&mood=...
router.get('/', (req: Request, res: Response) => {
  try {
    const { query, genre, mood } = req.query;
    const albums = store.getAlbums({
      query: typeof query === 'string' ? query : undefined,
      genre: typeof genre === 'string' ? genre : undefined,
      mood: typeof mood === 'string' ? mood : undefined
    });

    res.json({
      success: true,
      count: albums.length,
      albums,
      data: albums
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to retrieve albums'
    });
  }
});

// GET /api/albums/:id
router.get('/:id', (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const album = store.getAlbumById(id);

    if (!album) {
      return res.status(404).json({
        success: false,
        error: `Album with ID "${id}" was not found.`
      });
    }

    const artist = store.getArtistById(album.artistId);

    res.json({
      success: true,
      data: {
        ...album,
        artist
      }
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to retrieve album'
    });
  }
});

export default router;
