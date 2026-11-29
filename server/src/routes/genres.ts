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

// GET /api/genres
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const genres = await catalogueService.listGenres(req.user);
    res.json({
      success: true,
      count: genres.length,
      genres,
      data: genres,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to retrieve genres',
    });
  }
});

// GET /api/genres/:slug
router.get('/:slug', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const slug = Array.isArray(req.params.slug) ? req.params.slug[0] : req.params.slug;
    const { sort, limit, offset, mood, query, search } = req.query;

    const searchQuery =
      typeof query === 'string' && query.trim().length > 0
        ? query
        : typeof search === 'string'
        ? search
        : undefined;

    const result = await catalogueService.getGenreDetail(
      slug,
      {
        sort: typeof sort === 'string' ? sort : undefined,
        limit: parsePositiveInt(limit),
        offset: parsePositiveInt(offset),
        mood: typeof mood === 'string' ? mood : undefined,
        query: searchQuery,
      },
      req.user
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        error: `Genre "${slug}" was not found.`,
      });
    }

    res.json({
      success: true,
      genre: result.genre,
      albums: result.albums,
      total: result.total,
      hasMore: result.hasMore,
      data: {
        ...result.genre,
        albums: result.albums,
        total: result.total,
        hasMore: result.hasMore,
      },
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to retrieve genre details',
    });
  }
});

export default router;
