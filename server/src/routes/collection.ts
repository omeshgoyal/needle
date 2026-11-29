import { Router, Response } from 'express';
import { DEFAULT_DEMO_USER_ID } from '../data/store';
import { isSupabaseConfigured } from '../lib/supabase';
import { AuthenticatedRequest, optionalAuth } from '../middleware/auth';
import {
  assertNoRealPaymentFields,
  getCollection,
  MarketplaceError,
  purchaseSingleAlbumToCollection,
} from '../services/marketplaceService';

const router = Router();

function resolveUser(req: AuthenticatedRequest): { userId: string; accessToken?: string } | null {
  if (req.user) {
    return { userId: req.user.id, accessToken: req.user.accessToken };
  }

  if (isSupabaseConfigured()) {
    return null;
  }

  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  if (req.headers['x-require-auth'] === 'true' || Boolean(req.headers.authorization)) {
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

// GET /api/collection
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const identity = resolveUser(req);
    if (!identity) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required to view your collection.',
      });
    }

    const items = await getCollection(identity.userId, identity.accessToken);
    return res.json({
      success: true,
      count: items.length,
      collection: items,
      data: items,
    });
  } catch (err: any) {
    return handleError(res, err, 'Failed to retrieve collection.');
  }
});

// POST /api/collection (simulated direct checkout / purchase)
router.post('/', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const identity = resolveUser(req);
    if (!identity) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required to complete a purchase.',
      });
    }

    assertNoRealPaymentFields(req.body);

    const { albumId, format, pricePaid, buyerEmail } = req.body || {};

    if (!albumId || typeof albumId !== 'string' || !albumId.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Missing required string field "albumId".',
      });
    }

    const { item, order } = await purchaseSingleAlbumToCollection({
      userId: identity.userId,
      accessToken: identity.accessToken,
      albumId: albumId.trim(),
      format,
      pricePaid,
      buyerEmail: buyerEmail || req.user?.email || 'supporter@needle.fm',
    });

    return res.status(201).json({
      success: true,
      isSimulated: true,
      isSimulatedPurchase: true,
      note: 'Demo purchase - No real payment processed. Album has been added to your Needle collection.',
      order,
      data: item,
    });
  } catch (err: any) {
    return handleError(res, err, 'Failed to complete simulated purchase.');
  }
});

export default router;
