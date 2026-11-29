import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import {
  assertNoRealPaymentFields,
  checkout,
  getOrderById,
  getOrders,
  MarketplaceError,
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

// GET /api/orders
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const orders = await getOrders(req.user.id, req.user.accessToken);
    return res.json({
      success: true,
      count: orders.length,
      orders,
      data: orders,
    });
  } catch (err: any) {
    return handleError(res, err, 'Failed to retrieve orders.');
  }
});

// GET /api/orders/:id
router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const orderId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const order = await getOrderById(req.user.id, orderId, req.user.accessToken);

    return res.json({
      success: true,
      order,
      data: order,
    });
  } catch (err: any) {
    return handleError(res, err, 'Failed to retrieve order.');
  }
});

// POST /api/orders/checkout
router.post('/checkout', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    assertNoRealPaymentFields(req.body);

    const { buyerEmail, tipAmount, items } = req.body || {};

    if (items !== undefined && !Array.isArray(items)) {
      return res.status(400).json({
        success: false,
        error: 'Field "items" must be an array when provided.',
      });
    }

    const resolvedEmail =
      buyerEmail === undefined ? req.user.email : String(buyerEmail);

    const { order } = await checkout({
      userId: req.user.id,
      accessToken: req.user.accessToken,
      buyerEmail: resolvedEmail,
      tipAmount,
      directItems: items,
    });

    return res.status(201).json({
      success: true,
      isSimulated: true,
      note: 'Simulated demo checkout — no real payment processed.',
      order,
      data: order,
    });
  } catch (err: any) {
    return handleError(res, err, 'Failed to complete simulated checkout.');
  }
});

export default router;
