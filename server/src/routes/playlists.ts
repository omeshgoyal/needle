import { Router, Response } from 'express';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth';
import * as communityService from '../services/communityService';

const router = Router();

function getParam(param: string | string[]): string {
  return Array.isArray(param) ? param[0] : param;
}

// GET /api/playlists - List user's own playlists
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const playlists = await communityService.getPlaylists(req.user!.id, req.user!.accessToken);
    return res.json({ success: true, data: playlists });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to list playlists.' });
  }
});

// GET /api/playlists/public/:userId - List public playlists for a user
router.get('/public/:userId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetUserId = getParam(req.params.userId);
    const playlists = await communityService.getPublicPlaylists(targetUserId);
    return res.json({ success: true, data: playlists });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to list public playlists.' });
  }
});

// GET /api/playlists/:id - Get playlist detail
router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = getParam(req.params.id);
    const playlist = await communityService.getPlaylist(id, req.user?.id, req.user?.accessToken);
    if (!playlist) {
      return res.status(404).json({ success: false, error: 'Playlist not found or private.' });
    }
    return res.json({ success: true, data: playlist });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to get playlist.' });
  }
});

// POST /api/playlists - Create a new playlist
router.post('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, name, description, isPublic, coverUrl } = req.body || {};
    const playlistTitle = (title || name || '').trim();

    if (!playlistTitle) {
      return res.status(400).json({ success: false, error: 'Playlist title is required.' });
    }

    const playlist = await communityService.createPlaylist(
      req.user!.id,
      { title: playlistTitle, description, isPublic, coverUrl },
      req.user!.accessToken
    );

    return res.status(201).json({ success: true, data: playlist });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to create playlist.' });
  }
});

// PUT /api/playlists/:id - Update playlist
router.put('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = getParam(req.params.id);
    const { title, name, description, isPublic, coverUrl } = req.body || {};

    const playlist = await communityService.updatePlaylist(
      id,
      req.user!.id,
      { title: (title || name)?.trim(), description, isPublic, coverUrl },
      req.user!.accessToken
    );

    return res.json({ success: true, data: playlist });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to update playlist.' });
  }
});

// DELETE /api/playlists/:id - Delete playlist
router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = getParam(req.params.id);
    await communityService.deletePlaylist(id, req.user!.id, req.user!.accessToken);
    return res.json({ success: true, data: { id, deleted: true } });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to delete playlist.' });
  }
});

// POST /api/playlists/:id/tracks - Add track to playlist
router.post('/:id/tracks', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const playlistId = getParam(req.params.id);
    const { trackId, albumId } = req.body || {};

    if (!trackId || typeof trackId !== 'string') {
      return res.status(400).json({ success: false, error: 'trackId is required.' });
    }

    const item = await communityService.addTrackToPlaylist(
      playlistId,
      req.user!.id,
      trackId.trim(),
      albumId,
      req.user!.accessToken
    );

    return res.status(201).json({ success: true, data: item });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to add track to playlist.' });
  }
});

// DELETE /api/playlists/:id/tracks/:trackId - Remove track from playlist
router.delete('/:id/tracks/:trackId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const playlistId = getParam(req.params.id);
    const trackId = getParam(req.params.trackId);

    await communityService.removeTrackFromPlaylist(
      playlistId,
      req.user!.id,
      trackId,
      req.user!.accessToken
    );

    return res.json({ success: true, data: { trackId, removed: true } });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to remove track.' });
  }
});

// PUT /api/playlists/:id/tracks/reorder - Reorder tracks in playlist
router.put('/:id/tracks/reorder', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const playlistId = getParam(req.params.id);
    const { orderedTrackIds } = req.body || {};

    if (!Array.isArray(orderedTrackIds)) {
      return res.status(400).json({ success: false, error: 'orderedTrackIds array is required.' });
    }

    await communityService.reorderPlaylistTracks(
      playlistId,
      req.user!.id,
      orderedTrackIds,
      req.user!.accessToken
    );

    return res.json({ success: true, data: { reordered: true } });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to reorder tracks.' });
  }
});

export default router;
