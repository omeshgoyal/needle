import { Router, Request, Response } from 'express';
import { store } from '../data/store';

const router = Router();

// GET /api/artists
router.get('/', (_req: Request, res: Response) => {
  try {
    const artists = store.getArtists();
    res.json({
      success: true,
      count: artists.length,
      artists,
      data: artists
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to retrieve artists'
    });
  }
});

// GET /api/artists/:id
router.get('/:id', (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const artist = store.getArtistById(id);

    if (!artist) {
      return res.status(404).json({
        success: false,
        error: `Artist with ID "${id}" was not found.`
      });
    }

    res.json({
      success: true,
      data: artist
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to retrieve artist'
    });
  }
});

export default router;
