import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import {
  addToCart,
  clearCart,
  getCart,
  MarketplaceError,
  removeFromCart,
  updateCartItem,
} from '../services/marketplaceService';

const router = Router();

router.use(requireAuth);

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

// GET /api/cart
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const summary = await getCart(req.user.id, req.user.accessToken);
    return res.json({
      success: true,
      items: summary.items,
      itemCount: summary.itemCount,
      subtotal: summary.subtotal,
      data: summary.items,
    });
  } catch (err: any) {
    return handleError(res, err, 'Failed to retrieve cart.');
  }
});

// POST /api/cart
router.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const { albumId, format, quantity, customPrice } = req.body || {};

    if (!albumId || typeof albumId !== 'string' || !albumId.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Missing required string field "albumId".',
      });
    }

    const summary = await addToCart({
      userId: req.user.id,
      accessToken: req.user.accessToken,
      albumId: albumId.trim(),
      format,
      quantity,
      customPrice,
    });

    return res.status(201).json({
      success: true,
      items: summary.items,
      itemCount: summary.itemCount,
      subtotal: summary.subtotal,
      data: summary.items,
    });
  } catch (err: any) {
    return handleError(res, err, 'Failed to add item to cart.');
  }
});

// PUT /api/cart/:itemId
router.put('/:itemId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const itemId = Array.isArray(req.params.itemId) ? req.params.itemId[0] : req.params.itemId;
    const { quantity } = req.body || {};

    if (quantity === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required numeric field "quantity".',
      });
    }

    const summary = await updateCartItem({
      userId: req.user.id,
      accessToken: req.user.accessToken,
      itemId,
      quantity,
    });

    return res.json({
      success: true,
      items: summary.items,
      itemCount: summary.itemCount,
      subtotal: summary.subtotal,
      data: summary.items,
    });
  } catch (err: any) {
    return handleError(res, err, 'Failed to update cart item.');
  }
});

// DELETE /api/cart/:itemId
router.delete('/:itemId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const itemId = Array.isArray(req.params.itemId) ? req.params.itemId[0] : req.params.itemId;

    const summary = await removeFromCart({
      userId: req.user.id,
      accessToken: req.user.accessToken,
      itemId,
    });

    return res.json({
      success: true,
      items: summary.items,
      itemCount: summary.itemCount,
      subtotal: summary.subtotal,
      data: summary.items,
    });
  } catch (err: any) {
    return handleError(res, err, 'Failed to remove item from cart.');
  }
});

// DELETE /api/cart
router.delete('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const summary = await clearCart(req.user.id, req.user.accessToken);
    return res.json({
      success: true,
      items: summary.items,
      itemCount: summary.itemCount,
      subtotal: summary.subtotal,
      data: summary.items,
    });
  } catch (err: any) {
    return handleError(res, err, 'Failed to clear cart.');
  }
});

export default router;
