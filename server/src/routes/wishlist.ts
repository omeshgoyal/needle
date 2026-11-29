import { Router, Response } from 'express';
import { DEFAULT_DEMO_USER_ID } from '../data/store';
import { isSupabaseConfigured } from '../lib/supabase';
import { AuthenticatedRequest, optionalAuth } from '../middleware/auth';
import {
  getWishlist,
  getWishlistStatus,
  MarketplaceError,
  removeFromWishlist,
  toggleWishlist,
} from '../services/marketplaceService';

const router = Router();

function resolveUser(
  req: AuthenticatedRequest,
  options?: { requireExplicitAuth?: boolean }
): { userId: string; accessToken?: string } | null {
  if (req.user) {
    return { userId: req.user.id, accessToken: req.user.accessToken };
  }

  if (isSupabaseConfigured()) {
    return null;
  }

  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  if (
    options?.requireExplicitAuth ||
    req.headers['x-require-auth'] === 'true' ||
    Boolean(req.headers.authorization)
  ) {
    return null;
  }

  return { userId: DEFAULT_DEMO_USER_ID };
}

function handleError(res: Response, err: any, fallbackMessage: string) {
  if (err instanceof MarketplaceError) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.message,
    });
  }
  return res.status(500).json({
    success: false,
    error: err?.message || fallbackMessage,
  });
}

// GET /api/wishlist
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const identity = resolveUser(req);
    if (!identity) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required to view your wishlist.',
      });
    }

    const items = await getWishlist(identity.userId, identity.accessToken);
    return res.json({
      success: true,
      count: items.length,
      wishlist: items,
      data: items,
    });
  } catch (err: any) {
    return handleError(res, err, 'Failed to retrieve wishlist.');
  }
});

// POST /api/wishlist (toggle or explicit add/remove without duplicates)
router.post('/', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const identity = resolveUser(req);
    if (!identity) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required to update your wishlist.',
      });
    }

    const { albumId, action } = req.body || {};

    if (!albumId || typeof albumId !== 'string' || !albumId.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Missing required string field "albumId".',
      });
    }

    if (action !== undefined && action !== 'add' && action !== 'remove') {
      return res.status(400).json({
        success: false,
        error: 'Invalid action. Must be "add" or "remove" when provided.',
      });
    }

    const result = await toggleWishlist({
      userId: identity.userId,
      albumId: albumId.trim(),
      accessToken: identity.accessToken,
      action,
    });

    return res.json({
      success: true,
      isWishlisted: result.isWishlisted,
      item: result.item,
      wishlist: result.wishlist,
      totalWishlistCount: result.totalWishlistCount,
      message: result.isWishlisted
        ? 'Album added to your wishlist.'
        : 'Album removed from your wishlist.',
    });
  } catch (err: any) {
    return handleError(res, err, 'Failed to update wishlist.');
  }
});

// DELETE /api/wishlist/:albumId
router.delete('/:albumId', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const identity = resolveUser(req, { requireExplicitAuth: true });
    if (!identity) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required to modify your wishlist.',
      });
    }

    const albumId = Array.isArray(req.params.albumId)
      ? req.params.albumId[0]
      : req.params.albumId;

    if (!albumId || !albumId.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Missing albumId parameter.',
      });
    }

    const result = await removeFromWishlist(
      identity.userId,
      albumId.trim(),
      identity.accessToken
    );

    return res.json({
      success: true,
      isWishlisted: false,
      wishlist: result.wishlist,
      totalWishlistCount: result.totalWishlistCount,
      message: 'Album removed from your wishlist.',
    });
  } catch (err: any) {
    return handleError(res, err, 'Failed to remove album from wishlist.');
  }
});

// GET /api/wishlist/:albumId/status
router.get('/:albumId/status', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const identity = resolveUser(req);
    if (!identity) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required to check wishlist status.',
      });
    }

    const albumId = Array.isArray(req.params.albumId)
      ? req.params.albumId[0]
      : req.params.albumId;

    const status = await getWishlistStatus(
      identity.userId,
      albumId,
      identity.accessToken
    );

    return res.json({
      success: true,
      albumId: status.albumId,
      isWishlisted: status.isWishlisted,
    });
  } catch (err: any) {
    return handleError(res, err, 'Failed to check wishlist status.');
  }
});

export default router;
