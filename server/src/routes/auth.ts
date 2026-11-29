import { Router, Request, Response } from 'express';
import { getSupabaseAdmin, isSupabaseConfigured } from '../lib/supabase';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { getArtistByOwnerId, getOrCreateProfileForUser } from './profiles';

const router = Router();

// POST /api/auth/signup
// Server-side signup bypasses Supabase free-tier SMTP rate limit by confirming email immediately
router.post('/signup', async (req: Request, res: Response) => {
  try {
    const { email, password, username, displayName } = req.body;

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({ success: false, error: 'Valid email is required.' });
    }
    if (!password || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ success: false, error: 'Password must be at least 8 characters long.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = String(username || cleanEmail.split('@')[0])
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_');
    const cleanDisplayName = String(displayName || cleanUsername).trim();

    const admin = getSupabaseAdmin();
    if (!admin) {
      return res.status(503).json({
        success: false,
        error: 'Supabase admin service is not configured on the server.',
      });
    }

    // Try creating user with email_confirm: true (no confirmation email sent, zero rate limit)
    const { data, error } = await admin.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: {
        username: cleanUsername,
        display_name: cleanDisplayName,
      },
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
        // If account exists, update confirmation so user can immediately sign in with password
        try {
          const { data: listData } = await admin.auth.admin.listUsers();
          const existing = listData?.users?.find((u) => u.email?.toLowerCase() === cleanEmail);
          if (existing) {
            await admin.auth.admin.updateUserById(existing.id, {
              email_confirm: true,
              password,
            });
            return res.json({
              success: true,
              message: 'Account updated and confirmed. You can now sign in.',
              user: { id: existing.id, email: existing.email },
            });
          }
        } catch {
          // Fall through to 409
        }
        return res.status(409).json({
          success: false,
          error: 'An account with this email address already exists. Please sign in.',
        });
      }

      return res.status(400).json({
        success: false,
        error: error.message || 'Failed to create user account.',
      });
    }

    // Provision profile if profiles table is available
    if (data.user) {
      try {
        await admin.from('profiles').upsert(
          {
            id: data.user.id,
            username: cleanUsername,
            display_name: cleanDisplayName,
            account_status: 'active',
            is_artist: false,
            created_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );
      } catch {
        // Non-blocking
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Account created and confirmed.',
      user: { id: data.user?.id, email: data.user?.email },
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Server error during account creation.',
    });
  }
});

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
