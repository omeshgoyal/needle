import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import * as communityService from '../services/communityService';

const router = Router();

function getParam(param: string | string[]): string {
  return Array.isArray(param) ? param[0] : param;
}

// All notification routes require authentication
router.use(requireAuth);

// GET /api/notifications - List user's notifications
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limit = parseInt(String(req.query.limit || '20'), 10);
    const offset = parseInt(String(req.query.offset || '0'), 10);
    const unreadOnly = req.query.unreadOnly === 'true';

    const result = await communityService.getNotifications(
      req.user!.id,
      { limit, offset, unreadOnly },
      req.user!.accessToken
    );

    return res.json({
      success: true,
      data: result.data,
      notifications: result.data,
      total: result.total,
      unreadCount: result.unreadCount,
      pagination: { total: result.total, limit, offset },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to get notifications.' });
  }
});

// PUT /api/notifications/read-all - Mark all as read
router.put('/read-all', async (req: AuthenticatedRequest, res: Response) => {
  try {
    await communityService.markAllNotificationsRead(req.user!.id, req.user!.accessToken);
    return res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to mark notifications read.' });
  }
});

// GET /api/notifications/preferences - Get notification preferences
router.get('/preferences', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const prefs = await communityService.getNotificationPreferences(
      req.user!.id,
      req.user!.accessToken
    );
    return res.json({ success: true, data: prefs });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to get preferences.' });
  }
});

// PUT /api/notifications/preferences - Update notification preferences
router.put('/preferences', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const prefs = await communityService.updateNotificationPreferences(
      req.user!.id,
      req.body || {},
      req.user!.accessToken
    );
    return res.json({ success: true, data: prefs });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to update preferences.' });
  }
});

// PUT /api/notifications/:id/read - Mark single notification as read
router.put('/:id/read', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = getParam(req.params.id);
    await communityService.markNotificationRead(id, req.user!.id, req.user!.accessToken);
    return res.json({ success: true, data: { id, isRead: true } });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to mark notification read.' });
  }
});

// DELETE /api/notifications/:id - Delete single notification
router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = getParam(req.params.id);
    await communityService.deleteNotification(id, req.user!.id, req.user!.accessToken);
    return res.json({ success: true, data: { id, deleted: true } });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to delete notification.' });
  }
});

export default router;
