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

export default router;
