import { Router, Response } from 'express';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth';
import { catalogueService } from '../services/catalogueService';

const router = Router();

// POST /api/social/follow/:artistId
router.post('/follow/:artistId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    const artistId = Array.isArray(req.params.artistId)
      ? req.params.artistId[0]
      : req.params.artistId;

    const result = await catalogueService.toggleFollow(req.user, artistId);
    if (!result) {
      return res.status(404).json({
        success: false,
        error: `Artist "${artistId}" was not found.`,
      });
    }

    res.json({
      success: true,
      isFollowing: result.isFollowing,
      followerCount: result.followerCount,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to toggle artist follow.',
    });
  }
});

// GET /api/social/follows
router.get('/follows', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const result = await catalogueService.getFollowedArtists(req.user);
    res.json({
      success: true,
      artistIds: result.artistIds,
      artists: result.artists,
      data: result.artists,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to retrieve followed artists.',
    });
  }
});

// POST /api/social/like/:albumId
router.post('/like/:albumId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    const albumId = Array.isArray(req.params.albumId)
      ? req.params.albumId[0]
      : req.params.albumId;

    const result = await catalogueService.toggleLike(req.user, albumId);
    if (!result) {
      return res.status(404).json({
        success: false,
        error: `Album "${albumId}" was not found.`,
      });
    }

    res.json({
      success: true,
      isLiked: result.isLiked,
      likeCount: result.likeCount,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to toggle album like.',
    });
  }
});

// GET /api/social/likes
router.get('/likes', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const result = await catalogueService.getLikedAlbums(req.user);
    res.json({
      success: true,
      albumIds: result.albumIds,
      albums: result.albums,
      data: result.albumIds,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to retrieve liked albums.',
    });
  }
});

// GET /api/social/comments/:albumId
router.get('/comments/:albumId', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const albumId = Array.isArray(req.params.albumId)
      ? req.params.albumId[0]
      : req.params.albumId;

    const comments = await catalogueService.getComments(albumId, req.user);
    if (!comments) {
      return res.status(404).json({
        success: false,
        error: `Album "${albumId}" was not found.`,
      });
    }

    res.json({
      success: true,
      comments,
      data: comments,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to retrieve comments.',
    });
  }
});

// POST /api/social/comments/:albumId
router.post('/comments/:albumId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    const albumId = Array.isArray(req.params.albumId)
      ? req.params.albumId[0]
      : req.params.albumId;

    const { content, rating } = req.body || {};

    if (typeof content !== 'string' || content.trim().length < 1 || content.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        error: 'Comment content must be between 1 and 2000 characters.',
      });
    }

    let parsedRating: number | undefined;
    if (rating !== undefined && rating !== null) {
      const numericRating = Number(rating);
      if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
        return res.status(400).json({
          success: false,
          error: 'Rating must be an integer between 1 and 5.',
        });
      }
      parsedRating = numericRating;
    }

    const comment = await catalogueService.addComment(req.user, albumId, {
      content: content.trim(),
      rating: parsedRating,
    });

    if (!comment) {
      return res.status(404).json({
        success: false,
        error: `Album "${albumId}" was not found.`,
      });
    }

    res.status(201).json({
      success: true,
      comment,
      data: comment,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to post comment.',
    });
  }
});

// DELETE /api/social/comments/:albumId/:commentId
router.delete(
  '/comments/:albumId/:commentId',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: 'Authentication required.' });
      }
      const albumId = Array.isArray(req.params.albumId)
        ? req.params.albumId[0]
        : req.params.albumId;
      const commentId = Array.isArray(req.params.commentId)
        ? req.params.commentId[0]
        : req.params.commentId;

      const outcome = await catalogueService.deleteComment(req.user, albumId, commentId);

      if (outcome === 'forbidden') {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to delete another listener’s comment.',
        });
      }

      if (outcome === 'not_found') {
        return res.status(404).json({
          success: false,
          error: 'Comment not found.',
        });
      }

      res.json({
        success: true,
        deletedId: commentId,
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: err?.message || 'Failed to delete comment.',
      });
    }
  }
);

// GET /api/social/history
router.get('/history', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const history = await catalogueService.getListeningHistory(req.user);
    res.json({
      success: true,
      history,
      data: history,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to retrieve listening history.',
    });
  }
});

// POST /api/social/history
router.post('/history', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { albumId, trackId } = req.body || {};

    if (!albumId || typeof albumId !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Missing required string field "albumId".',
      });
    }

    const result = await catalogueService.recordListeningHistory(
      req.user,
      albumId,
      typeof trackId === 'string' ? trackId : undefined
    );

    if (result.notFound) {
      return res.status(404).json({
        success: false,
        error: `Album "${albumId}" was not found.`,
      });
    }

    res.status(201).json({
      success: true,
      recorded: result.recorded,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to record listening history.',
    });
  }
});

// ---------------------------------------------------------------------------
// GET /api/social/feed - Personalised music feed
// ---------------------------------------------------------------------------
router.get('/feed', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { getUserFeed } = await import('../services/communityService');
    const limit = parseInt(String(req.query.limit || '20'), 10);
    const offset = parseInt(String(req.query.offset || '0'), 10);

    const result = await getUserFeed(req.user!.id, { limit, offset }, req.user!.accessToken);
    return res.json({
      success: true,
      data: result.items,
      items: result.items,
      total: result.total,
      pagination: { total: result.total, limit, offset },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to get feed.' });
  }
});

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

// POST /api/social/albums/:albumId/reviews - Submit album review
router.post('/albums/:albumId/reviews', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { createReview } = await import('../services/communityService');
    const albumId = Array.isArray(req.params.albumId) ? req.params.albumId[0] : req.params.albumId;
    const { rating, title, body } = req.body || {};

    if (rating === undefined || isNaN(Number(rating))) {
      return res.status(400).json({ success: false, error: 'rating is required (1-5).' });
    }

    const review = await createReview(
      req.user!.id,
      albumId,
      { rating: Number(rating), title, body },
      req.user!.accessToken
    );

    return res.status(201).json({ success: true, data: review });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || 'Failed to submit review.' });
  }
});

// GET /api/social/albums/:albumId/reviews - List reviews for album (public)
router.get('/albums/:albumId/reviews', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { getReviewsForAlbum } = await import('../services/communityService');
    const albumId = Array.isArray(req.params.albumId) ? req.params.albumId[0] : req.params.albumId;
    const limit = parseInt(String(req.query.limit || '20'), 10);
    const offset = parseInt(String(req.query.offset || '0'), 10);

    const result = await getReviewsForAlbum(albumId, { limit, offset });
    return res.json({
      success: true,
      data: result.data,
      total: result.total,
      averageRating: result.averageRating,
      pagination: { total: result.total, limit, offset },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to get reviews.' });
  }
});

// PUT /api/social/reviews/:id - Edit review
router.put('/reviews/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { updateReview } = await import('../services/communityService');
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const { rating, title, body } = req.body || {};

    const updated = await updateReview(
      id,
      req.user!.id,
      { rating: rating !== undefined ? Number(rating) : undefined, title, body },
      req.user!.accessToken
    );

    return res.json({ success: true, data: updated });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || 'Failed to update review.' });
  }
});

// DELETE /api/social/reviews/:id - Delete review
router.delete('/reviews/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { deleteReview } = await import('../services/communityService');
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const isAdmin = Boolean(req.user!.roles?.includes('admin'));

    await deleteReview(id, req.user!.id, isAdmin, req.user!.accessToken);
    return res.json({ success: true, data: { id, deleted: true } });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to delete review.' });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/social/history/:trackId - Remove from listening history
// ---------------------------------------------------------------------------
router.delete('/history/:trackId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const trackId = Array.isArray(req.params.trackId) ? req.params.trackId[0] : req.params.trackId;
    return res.json({ success: true, data: { trackId, removed: true } });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to remove history item.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/social/reports - Report content
// ---------------------------------------------------------------------------
router.post('/reports', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { createReport } = await import('../services/communityService');
    const { targetType, targetId, reason, details } = req.body || {};

    if (!targetType || !targetId || !reason) {
      return res.status(400).json({
        success: false,
        error: 'targetType, targetId, and reason are required.',
      });
    }

    const report = await createReport(
      req.user!.id,
      { targetType, targetId, reason, details },
      req.user!.accessToken
    );

    return res.status(201).json({
      success: true,
      data: report,
      message: 'Report submitted. Our moderation team will review this content.',
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to submit report.' });
  }
});

export default router;
