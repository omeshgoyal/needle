import { Router, Response } from 'express';
import { AuthenticatedRequest, optionalAuth } from '../middleware/auth';
import { catalogueService } from '../services/catalogueService';

const router = Router();

function parsePositiveInt(raw: unknown): number | undefined {
  if (typeof raw !== 'string') return undefined;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return parsed;
}

// GET /api/albums?query=...&search=...&genre=...&mood=...&sort=...&section=...&limit=...&offset=...
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { query, search, genre, mood, sort, section, limit, offset } = req.query;

    const searchQuery =
      typeof query === 'string' && query.trim().length > 0
        ? query
        : typeof search === 'string'
        ? search
        : undefined;

    const result = await catalogueService.listAlbums(
      {
        query: searchQuery,
        genre: typeof genre === 'string' ? genre : undefined,
        mood: typeof mood === 'string' ? mood : undefined,
        sort: typeof sort === 'string' ? sort : undefined,
        section: typeof section === 'string' ? section : undefined,
        limit: parsePositiveInt(limit),
        offset: parsePositiveInt(offset),
      },
      req.user
    );

    res.json({
      success: true,
      count: result.albums.length,
      total: result.total,
      hasMore: result.hasMore,
      albums: result.albums,
      data: result.albums,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to retrieve albums',
    });
  }
});

// GET /api/albums/:id
router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const detail = await catalogueService.getAlbumDetail(id, req.user);

    if (!detail) {
      return res.status(404).json({
        success: false,
        error: `Album with ID "${id}" was not found.`,
      });
    }

    res.json({
      success: true,
      album: detail.album,
      data: {
        ...detail.album,
        artist: detail.artist,
        otherReleases: detail.otherReleases,
        relatedAlbums: detail.relatedAlbums,
        comments: detail.comments,
        likeCount: detail.likeCount,
        isLiked: detail.isLiked,
      },
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to retrieve album',
    });
  }
});

export default router;
