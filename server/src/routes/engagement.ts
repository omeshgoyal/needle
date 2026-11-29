import { Router, Response } from 'express';
import {
  AuthenticatedRequest,
  optionalAuth,
  requireAuth,
  requireApprovedArtist,
  requireNotSuspended,
} from '../middleware/auth';
import * as communityService from '../services/communityService';
import { ListeningPartyStatus } from '../types';

const router = Router();

function getParam(param: string | string[]): string {
  return Array.isArray(param) ? param[0] : param;
}

// ===========================================================================
// DOWNLOAD CODES
// ===========================================================================

// POST /api/engagement/download-codes - Create download code (artist only)
router.post(
  '/download-codes',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { albumId, batchName, expiresAt, code } = req.body || {};

      if (!albumId || typeof albumId !== 'string') {
        return res.status(400).json({ success: false, error: 'albumId is required.' });
      }

      const item = await communityService.createDownloadCode(
        req.user!.id,
        { albumId: albumId.trim(), batchName, expiresAt, code },
        req.user!.accessToken
      );

      return res.status(201).json({ success: true, data: item });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to create code.' });
    }
  }
);

// GET /api/engagement/download-codes - List own download codes (artist only)
router.get(
  '/download-codes',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const albumId = typeof req.query.albumId === 'string' ? req.query.albumId : undefined;
      const codes = await communityService.getDownloadCodes(
        req.user!.id,
        albumId,
        req.user!.accessToken
      );
      return res.json({ success: true, data: codes });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to list codes.' });
    }
  }
);

// POST /api/engagement/download-codes/redeem - Redeem code (any authenticated user)
router.post('/download-codes/redeem', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { code } = req.body || {};
    if (!code || typeof code !== 'string') {
      return res.status(400).json({ success: false, error: 'code is required.' });
    }

    const result = await communityService.redeemDownloadCode(
      req.user!.id,
      code,
      req.user!.accessToken
    );

    return res.json({ success: true, data: result });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || 'Failed to redeem code.' });
  }
});

// ===========================================================================
// PRIVATE STREAMING LINKS
// ===========================================================================

// POST /api/engagement/private-streams - Create link (artist only)
router.post(
  '/private-streams',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { albumId, label, maxPlays, expiresAt } = req.body || {};

      if (!albumId || typeof albumId !== 'string') {
        return res.status(400).json({ success: false, error: 'albumId is required.' });
      }

      const stream = await communityService.createPrivateStream(
        req.user!.id,
        { albumId: albumId.trim(), label, maxPlays, expiresAt },
        req.user!.accessToken
      );

      return res.status(201).json({ success: true, data: stream });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to create private stream.' });
    }
  }
);

// GET /api/engagement/private-streams - List own private streams (artist only)
router.get(
  '/private-streams',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const streams = await communityService.getPrivateStreams(
        req.user!.id,
        req.user!.accessToken
      );
      return res.json({ success: true, data: streams });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to list streams.' });
    }
  }
);

// DELETE /api/engagement/private-streams/:id - Revoke private stream
router.delete(
  '/private-streams/:id',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = getParam(req.params.id);
      await communityService.revokePrivateStream(id, req.user!.id, req.user!.accessToken);
      return res.json({ success: true, data: { id, revoked: true } });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to revoke stream.' });
    }
  }
);

// GET /api/engagement/private-streams/:token - Resolve token (public/listener)
router.get('/private-streams/:token', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const token = getParam(req.params.token);
    const result = await communityService.resolvePrivateStream(token);
    if (!result.valid) {
      return res.status(404).json({ success: false, error: result.error || 'Stream link invalid.' });
    }
    return res.json({ success: true, data: result.album });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to resolve stream link.' });
  }
});

// ===========================================================================
// LISTENING PARTIES
// ===========================================================================

// POST /api/engagement/parties - Create party (artist only)
router.post(
  '/parties',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { albumId, title, description, scheduledStartAt, isPublic } = req.body || {};

      if (!albumId || !title || !scheduledStartAt) {
        return res.status(400).json({
          success: false,
          error: 'albumId, title, and scheduledStartAt are required.',
        });
      }

      const party = await communityService.createListeningParty(
        req.user!.id,
        { albumId, title, description, scheduledStartAt, isPublic },
        req.user!.accessToken
      );

      return res.status(201).json({ success: true, data: party });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to create party.' });
    }
  }
);

// GET /api/engagement/parties - List parties (public)
router.get('/parties', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const limit = parseInt(String(req.query.limit || '20'), 10);
    const offset = parseInt(String(req.query.offset || '0'), 10);

    const result = await communityService.getListeningParties({ status, limit, offset });
    return res.json({
      success: true,
      data: result.data,
      total: result.total,
      pagination: { total: result.total, limit, offset },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to list parties.' });
  }
});

// GET /api/engagement/parties/:id - Get party detail (public)
router.get('/parties/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = getParam(req.params.id);
    const party = await communityService.getListeningParty(id);
    if (!party) {
      return res.status(404).json({ success: false, error: 'Party not found.' });
    }
    return res.json({ success: true, data: party });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to get party.' });
  }
});

// PUT /api/engagement/parties/:id - Update party status (host only)
router.put(
  '/parties/:id',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = getParam(req.params.id);
      const { status } = req.body || {};

      const validStatuses: ListeningPartyStatus[] = ['scheduled', 'live', 'ended', 'cancelled'];
      if (!status || !validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          error: `status must be one of: ${validStatuses.join(', ')}`,
        });
      }

      const party = await communityService.updatePartyStatus(
        id,
        req.user!.id,
        status,
        req.user!.accessToken
      );

      return res.json({ success: true, data: party });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to update party.' });
    }
  }
);

// POST /api/engagement/parties/:id/join - Join party
router.post('/parties/:id/join', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = getParam(req.params.id);
    const participant = await communityService.joinListeningParty(
      id,
      req.user!.id,
      req.user!.accessToken
    );
    return res.json({ success: true, data: participant });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to join party.' });
  }
});

// GET /api/engagement/parties/:id/messages - Get party messages
router.get('/parties/:id/messages', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = getParam(req.params.id);
    const limit = parseInt(String(req.query.limit || '100'), 10);
    const offset = parseInt(String(req.query.offset || '0'), 10);

    const messages = await communityService.getPartyMessages(id, { limit, offset });
    return res.json({ success: true, data: messages });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to get messages.' });
  }
});

// POST /api/engagement/parties/:id/messages - Send party chat message
router.post('/parties/:id/messages', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = getParam(req.params.id);
    const { content, message } = req.body || {};
    const text = (content || message || '').trim();

    if (!text) {
      return res.status(400).json({ success: false, error: 'Message content cannot be empty.' });
    }

    const created = await communityService.sendPartyMessage(
      id,
      req.user!.id,
      text,
      req.user!.accessToken
    );

    return res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to send message.' });
  }
});

// PUT /api/engagement/parties/:id/sync - Sync playback (host only)
router.put(
  '/parties/:id/sync',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = getParam(req.params.id);
      const { position, isPlaying = true, trackId } = req.body || {};

      await communityService.syncPartyPlayback(
        id,
        req.user!.id,
        Number(position || 0),
        Boolean(isPlaying),
        trackId,
        req.user!.accessToken
      );

      return res.json({ success: true, data: { synced: true, position, isPlaying } });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to sync playback.' });
    }
  }
);

// ===========================================================================
// SIMULATED SUBSCRIPTIONS
// ===========================================================================

// GET /api/engagement/tiers/:artistId - List subscription tiers (public)
router.get('/tiers/:artistId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artistId = getParam(req.params.artistId);
    const tiers = await communityService.getSubscriptionTiers(artistId);
    return res.json({ success: true, data: tiers, isSimulated: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to get tiers.' });
  }
});

// POST /api/engagement/tiers - Create subscription tier (artist only)
router.post(
  '/tiers',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { name, priceMonthly, description, perks } = req.body || {};

      if (!name || priceMonthly === undefined) {
        return res.status(400).json({ success: false, error: 'name and priceMonthly are required.' });
      }

      const tier = await communityService.createSubscriptionTier(
        req.user!.id,
        { name, priceMonthly, description, perks },
        req.user!.accessToken
      );

      return res.status(201).json({ success: true, data: tier, isSimulated: true });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to create tier.' });
    }
  }
);

// POST /api/engagement/subscriptions - Subscribe to tier (listener)
router.post('/subscriptions', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { tierId } = req.body || {};
    if (!tierId || typeof tierId !== 'string') {
      return res.status(400).json({ success: false, error: 'tierId is required.' });
    }

    const result = await communityService.subscribe(
      req.user!.id,
      tierId.trim(),
      req.user!.accessToken
    );

    return res.status(201).json({
      success: true,
      ...result,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to subscribe.' });
  }
});

// DELETE /api/engagement/subscriptions/:id - Cancel subscription
router.delete('/subscriptions/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = getParam(req.params.id);
    await communityService.cancelSubscription(id, req.user!.id, req.user!.accessToken);
    return res.json({
      success: true,
      data: { id, cancelled: true },
      isSimulated: true,
      note: 'Simulated subscription cancelled.',
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to cancel subscription.' });
  }
});

export default router;
