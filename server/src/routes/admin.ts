/**
 * routes/admin.ts
 * Admin-only management routes for the Needle music marketplace.
 * All routes require requireAuth + requireAdmin middleware.
 */

import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth, requireAdmin } from '../middleware/auth';
import * as adminService from '../services/adminService';

const router = Router();

// All routes in this file require admin
router.use(requireAuth, requireAdmin);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseIntParam(value: any, defaultVal: number): number {
  const parsed = parseInt(String(value ?? defaultVal), 10);
  return isNaN(parsed) ? defaultVal : parsed;
}

function getParamId(param: string | string[]): string {
  return Array.isArray(param) ? param[0] : param;
}

function sendError(res: Response, err: any, defaultStatus = 500): Response {
  const msg: string = err?.message || 'Internal server error.';
  const status = msg.includes('not found') ? 404 : defaultStatus;
  return res.status(status).json({ success: false, error: msg });
}

// ---------------------------------------------------------------------------
// GET /api/admin/stats
// ---------------------------------------------------------------------------

router.get('/stats', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const stats = await adminService.getAdminStats();
    return res.json({ success: true, data: stats });
  } catch (err: any) {
    return sendError(res, err);
  }
});

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

router.get('/users', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limit = Math.min(parseIntParam(req.query.limit, 20), 100);
    const offset = parseIntParam(req.query.offset, 0);
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;

    const result = await adminService.listUsers({ limit, offset, search });
    return res.json({
      success: true,
      data: result.data,
      pagination: { total: result.total, limit, offset },
    });
  } catch (err: any) {
    return sendError(res, err);
  }
});

router.get('/users/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { isSupabaseConfigured, getSupabaseAdmin } = await import('../lib/supabase');

    if (!isSupabaseConfigured()) {
      return res.status(404).json({ success: false, error: 'User not found (offline mode).' });
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) return res.status(500).json({ success: false, error: error.message });
    if (!data) return res.status(404).json({ success: false, error: 'User not found.' });

    return res.json({ success: true, data });
  } catch (err: any) {
    return sendError(res, err);
  }
});

router.put('/users/:id/suspend', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    const { reason } = req.body ?? {};
    if (!reason || typeof reason !== 'string' || !reason.trim()) {
      return res.status(400).json({ success: false, error: 'reason is required.' });
    }

    const targetId = getParamId(req.params.id);
    await adminService.suspendUser(targetId, req.user.id, reason.trim());
    return res.json({ success: true, data: { userId: targetId, suspended: true } });
  } catch (err: any) {
    return sendError(res, err);
  }
});

router.put('/users/:id/reinstate', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const targetId = getParamId(req.params.id);
    await adminService.reinstateUser(targetId, req.user.id);
    return res.json({ success: true, data: { userId: targetId, suspended: false } });
  } catch (err: any) {
    return sendError(res, err);
  }
});

// ---------------------------------------------------------------------------
// Artists
// ---------------------------------------------------------------------------

router.get('/artists', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limit = Math.min(parseIntParam(req.query.limit, 20), 100);
    const offset = parseIntParam(req.query.offset, 0);
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;

    const result = await adminService.listArtists({ limit, offset, status });
    return res.json({
      success: true,
      data: result.data,
      pagination: { total: result.total, limit, offset },
    });
  } catch (err: any) {
    return sendError(res, err);
  }
});

router.put('/artists/:id/suspend', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    const { reason } = req.body ?? {};
    if (!reason || typeof reason !== 'string' || !reason.trim()) {
      return res.status(400).json({ success: false, error: 'reason is required.' });
    }

    const artistId = getParamId(req.params.id);
    await adminService.suspendArtist(artistId, req.user.id, reason.trim());
    return res.json({ success: true, data: { artistId, suspended: true } });
  } catch (err: any) {
    return sendError(res, err);
  }
});

router.put('/artists/:id/reinstate', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const artistId = getParamId(req.params.id);
    await adminService.reinstateArtist(artistId, req.user.id);
    return res.json({ success: true, data: { artistId, suspended: false } });
  } catch (err: any) {
    return sendError(res, err);
  }
});

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

router.get('/products', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limit = Math.min(parseIntParam(req.query.limit, 20), 100);
    const offset = parseIntParam(req.query.offset, 0);

    const { isSupabaseConfigured, getSupabaseAdmin } = await import('../lib/supabase');

    if (!isSupabaseConfigured()) {
      return res.json({
        success: true,
        data: [],
        pagination: { total: 0, limit, offset },
      });
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const { data, count, error } = await supabase
      .from('products')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) return res.status(500).json({ success: false, error: error.message });

    return res.json({
      success: true,
      data: data ?? [],
      pagination: { total: count ?? 0, limit, offset },
    });
  } catch (err: any) {
    return sendError(res, err);
  }
});

router.put('/products/:id/moderate', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    const { action } = req.body ?? {};
    if (action !== 'hide' && action !== 'restore') {
      return res
        .status(400)
        .json({ success: false, error: 'action must be "hide" or "restore".' });
    }

    const productId = getParamId(req.params.id);
    await adminService.moderateProduct(productId, action, req.user.id);
    return res.json({
      success: true,
      data: { productId, action, moderated: true },
    });
  } catch (err: any) {
    return sendError(res, err);
  }
});

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

router.get('/orders', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limit = Math.min(parseIntParam(req.query.limit, 20), 100);
    const offset = parseIntParam(req.query.offset, 0);

    const result = await adminService.listAllOrders({ limit, offset });
    return res.json({
      success: true,
      data: result.data,
      pagination: { total: result.total, limit, offset },
    });
  } catch (err: any) {
    return sendError(res, err);
  }
});

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

router.get('/reports', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limit = Math.min(parseIntParam(req.query.limit, 20), 100);
    const offset = parseIntParam(req.query.offset, 0);
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;

    const result = await adminService.listReports({ status, limit, offset });
    return res.json({
      success: true,
      data: result.data,
      pagination: { total: result.total, limit, offset },
    });
  } catch (err: any) {
    return sendError(res, err);
  }
});

router.put('/reports/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    const { resolution } = req.body ?? {};
    if (!resolution || typeof resolution !== 'string' || !resolution.trim()) {
      return res.status(400).json({ success: false, error: 'resolution is required.' });
    }

    const reportId = getParamId(req.params.id);
    await adminService.resolveReport(reportId, resolution.trim(), req.user.id);
    return res.json({ success: true, data: { reportId, resolved: true } });
  } catch (err: any) {
    return sendError(res, err);
  }
});

// ---------------------------------------------------------------------------
// Audit Logs
// ---------------------------------------------------------------------------

router.get('/audit-logs', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limit = Math.min(parseIntParam(req.query.limit, 20), 100);
    const offset = parseIntParam(req.query.offset, 0);
    const adminId = typeof req.query.adminId === 'string' ? req.query.adminId : undefined;

    const result = await adminService.getAuditLogs({ limit, offset, adminId });
    return res.json({
      success: true,
      data: result.data,
      pagination: { total: result.total, limit, offset },
    });
  } catch (err: any) {
    return sendError(res, err);
  }
});

// ---------------------------------------------------------------------------
// Genres
// ---------------------------------------------------------------------------

router.get('/genres', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const data = await adminService.listGenres();
    return res.json({ success: true, data });
  } catch (err: any) {
    return sendError(res, err);
  }
});

router.post('/genres', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    const { name, slug } = req.body ?? {};
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, error: 'name is required.' });
    }
    if (!slug || typeof slug !== 'string' || !slug.trim()) {
      return res.status(400).json({ success: false, error: 'slug is required.' });
    }

    const data = await adminService.createGenre(name.trim(), slug.trim(), req.user.id);
    return res.status(201).json({ success: true, data });
  } catch (err: any) {
    return sendError(res, err);
  }
});

router.put('/genres/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    const { name, slug, featured } = req.body ?? {};
    const updates: { name?: string; slug?: string; featured?: boolean } = {};
    if (typeof name === 'string') updates.name = name.trim();
    if (typeof slug === 'string') updates.slug = slug.trim();
    if (typeof featured === 'boolean') updates.featured = featured;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, error: 'No valid fields to update.' });
    }

    const genreId = getParamId(req.params.id);
    const data = await adminService.updateGenre(genreId, updates, req.user.id);
    return res.json({ success: true, data });
  } catch (err: any) {
    return sendError(res, err);
  }
});

router.delete('/genres/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const genreId = getParamId(req.params.id);
    await adminService.deleteGenre(genreId, req.user.id);
    return res.json({ success: true, data: { genreId, deleted: true } });
  } catch (err: any) {
    return sendError(res, err);
  }
});

// ---------------------------------------------------------------------------
// Featured Content
// ---------------------------------------------------------------------------

router.get('/featured', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const data = await adminService.getFeaturedContent();
    return res.json({ success: true, data });
  } catch (err: any) {
    return sendError(res, err);
  }
});

router.put('/featured', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    const { type, id, featured } = req.body ?? {};

    if (type !== 'album' && type !== 'artist') {
      return res
        .status(400)
        .json({ success: false, error: 'type must be "album" or "artist".' });
    }
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ success: false, error: 'id is required.' });
    }
    if (typeof featured !== 'boolean') {
      return res.status(400).json({ success: false, error: 'featured must be a boolean.' });
    }

    await adminService.setFeaturedContent(type, id, featured, req.user.id);
    return res.json({ success: true, data: { type, id, featured } });
  } catch (err: any) {
    return sendError(res, err);
  }
});

export default router;
