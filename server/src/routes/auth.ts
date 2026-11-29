import { Router, Request, Response } from 'express';
import { isSupabaseConfigured } from '../lib/supabase';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { getArtistByOwnerId, getOrCreateProfileForUser } from './profiles';

const router = Router();

// GET /api/auth/status
router.get('/status', (_req: Request, res: Response) => {
  const supabaseConfigured = isSupabaseConfigured();
  const features = {
    emailAuth: supabaseConfigured,
    passwordReset: supabaseConfigured,
    storage: supabaseConfigured,
  };

  res.json({
    success: true,
    supabaseConfigured,
    features,
  });
});

// GET /api/auth/me (protected)
router.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required.',
      });
    }

    const profile = await getOrCreateProfileForUser(req.user);
    const artistProfile = await getArtistByOwnerId(req.user.id, req.user.accessToken);

    res.json({
      success: true,
      user: {
        id: req.user.id,
        email: req.user.email,
      },
      profile,
      artistProfile,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to load authenticated user.',
    });
  }
});

export default router;
