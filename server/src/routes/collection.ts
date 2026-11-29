import { Router, Request, Response } from 'express';
import { store } from '../data/store';

const router = Router();

// GET /api/collection
router.get('/', (_req: Request, res: Response) => {
  try {
    const items = store.getCollection();
    res.json({
      success: true,
      count: items.length,
      collection: items,
      data: items
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to retrieve collection'
    });
  }
});

// POST /api/collection (simulated checkout / purchase)
router.post('/', (req: Request, res: Response) => {
  try {
    const { albumId, format, pricePaid, buyerEmail } = req.body;

    if (!albumId || typeof albumId !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Missing required string field "albumId".'
      });
    }

    const collectionItem = store.addToCollection({
      albumId,
      format,
      pricePaid,
      buyerEmail
    });

    res.status(201).json({
      success: true,
      isSimulatedPurchase: true,
      note: 'Demo purchase - No real payment processed. Album has been added to your Needle collection.',
      data: collectionItem
    });
  } catch (err: any) {
    res.status(404).json({
      success: false,
      error: err.message || 'Failed to complete simulated purchase'
    });
  }
});

export default router;
