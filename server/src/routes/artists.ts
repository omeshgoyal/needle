import { Router, Response } from 'express';
import { AuthenticatedRequest, optionalAuth } from '../middleware/auth';
import { catalogueService } from '../services/catalogueService';

const router = Router();

// GET /api/artists?query=...&genre=...
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { query, search, genre } = req.query;
    const searchQuery =
      typeof query === 'string' && query.trim().length > 0
        ? query
        : typeof search === 'string'
        ? search
        : undefined;

    const artists = await catalogueService.listArtists(
      {
        query: searchQuery,
        genre: typeof genre === 'string' ? genre : undefined,
      },
      req.user
    );

    res.json({
      success: true,
      count: artists.length,
      artists,
      data: artists,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to retrieve artists',
    });
  }
});

// GET /api/artists/:id
router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const detail = await catalogueService.getArtistDetail(id, req.user);

    if (!detail) {
      return res.status(404).json({
        success: false,
        error: `Artist with ID "${id}" was not found.`,
      });
    }

    res.json({
      success: true,
      artist: detail.artist,
      albums: detail.albums,
      announcements: detail.announcements,
      followerCount: detail.followerCount,
      isFollowing: detail.isFollowing,
      data: {
        ...detail.artist,
        albums: detail.albums,
        announcements: detail.announcements,
        followerCount: detail.followerCount,
        isFollowing: detail.isFollowing,
      },
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to retrieve artist',
    });
  }
});

export default router;
