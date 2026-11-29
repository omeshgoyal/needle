import { Router, Request, Response } from 'express';
import { store } from '../data/store';

const router = Router();

// GET /api/wishlist
router.get('/', (_req: Request, res: Response) => {
  try {
    const items = store.getWishlist();
    res.json({
      success: true,
      count: items.length,
      wishlist: items,
      data: items
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to retrieve wishlist'
    });
  }
});

// POST /api/wishlist (toggle save)
router.post('/', (req: Request, res: Response) => {
  try {
    const { albumId } = req.body;

    if (!albumId || typeof albumId !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Missing required string field "albumId".'
      });
    }

    const result = store.toggleWishlist(albumId);
    const wishlist = store.getWishlist();

    res.json({
      success: true,
      isWishlisted: result.isWishlisted,
      item: result.item,
      totalWishlistCount: wishlist.length,
      message: result.isWishlisted
        ? 'Album added to your wishlist.'
        : 'Album removed from your wishlist.'
    });
  } catch (err: any) {
    res.status(404).json({
      success: false,
      error: err.message || 'Album not found'
    });
  }
});

// GET /api/wishlist/:albumId/status
router.get('/:albumId/status', (req: Request, res: Response) => {
  try {
    const albumId = Array.isArray(req.params.albumId) ? req.params.albumId[0] : req.params.albumId;
    const isWishlisted = store.isWishlisted(albumId);
    res.json({
      success: true,
      albumId,
      isWishlisted
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to check wishlist status'
    });
  }
});

export default router;
