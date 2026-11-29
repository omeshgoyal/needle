/**
 * routes/applications.ts
 * Artist application routes for the Needle music marketplace.
 *
 * Routes:
 *   POST   /api/applications         - Submit artist application (requireAuth + requireNotSuspended)
 *   GET    /api/applications/me      - Get own application (requireAuth)
 *   PUT    /api/applications/me      - Update draft/resubmit rejected (requireAuth)
 *   GET    /api/applications         - List all (requireAuth + requireAdmin)
 *   GET    /api/applications/:id     - Get one (requireAuth + requireAdmin)
 *   PUT    /api/applications/:id     - Approve/reject (requireAuth + requireAdmin)
 */

import { Router, Response } from 'express';
import { randomUUID as uuidv4 } from 'crypto';
import {
  AuthenticatedRequest,
  requireAuth,
  requireAdmin,
  requireNotSuspended,
} from '../middleware/auth';
import { getSupabaseAdmin, getSupabaseForToken, isSupabaseConfigured } from '../lib/supabase';
import {
  offlineApplications,
  OfflineApplication,
  approveApplication,
  rejectApplication,
} from '../services/adminService';
import { ArtistApplicationStatus } from '../types';

const router = Router();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function now(): string {
  return new Date().toISOString();
}

function validateApplicationBody(body: any): {
  valid: boolean;
  error?: string;
  data?: Partial<OfflineApplication>;
} {
  const {
    artistName,
    artistType,
    bio,
    location,
    genres,
    website,
    socialLinks,
    musicSamples,
    contactEmail,
    reasonForJoining,
    supportingInfo,
  } = body ?? {};

  if (!artistName || typeof artistName !== 'string' || artistName.trim().length < 2) {
    return { valid: false, error: 'artistName must be at least 2 characters.' };
  }

  const validTypes = ['individual', 'band', 'label', 'other'];
  if (artistType && !validTypes.includes(artistType)) {
    return { valid: false, error: `artistType must be one of: ${validTypes.join(', ')}.` };
  }

  return {
    valid: true,
    data: {
      artist_name: artistName.trim(),
      artist_type: artistType ?? 'individual',
      bio: typeof bio === 'string' ? bio.trim() : '',
      location: typeof location === 'string' ? location.trim() : '',
      genres: Array.isArray(genres) ? genres.filter((g: any) => typeof g === 'string') : [],
      website: typeof website === 'string' ? website.trim() : undefined,
      social_links: typeof socialLinks === 'object' && socialLinks !== null ? socialLinks : {},
      music_samples: Array.isArray(musicSamples)
        ? musicSamples.filter((u: any) => typeof u === 'string')
        : [],
      contact_email: typeof contactEmail === 'string' ? contactEmail.trim() : undefined,
      reason_for_joining:
        typeof reasonForJoining === 'string' ? reasonForJoining.trim() : undefined,
      supporting_info: typeof supportingInfo === 'string' ? supportingInfo.trim() : undefined,
    },
  };
}

// ---------------------------------------------------------------------------
// POST /api/applications - Submit new application
// ---------------------------------------------------------------------------

router.post(
  '/',
  requireAuth,
  requireNotSuspended,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: 'Authentication required.' });
      }

      const validation = validateApplicationBody(req.body);
      if (!validation.valid) {
        return res.status(400).json({ success: false, error: validation.error });
      }

      const userId = req.user.id;

      if (!isSupabaseConfigured()) {
        // Check for existing application
        const existing = Array.from(offlineApplications.values()).find(
          (a) => a.user_id === userId
        );
        if (existing) {
          if (existing.status === 'submitted' || existing.status === 'under_review') {
            return res.status(409).json({
              success: false,
              error: 'You already have a pending application.',
              code: 'APPLICATION_PENDING',
            });
          }
          if (existing.status === 'approved') {
            return res.status(409).json({
              success: false,
              error: 'Your application is already approved.',
              code: 'ALREADY_APPROVED',
            });
          }
        }

        const appId = uuidv4();
        const newApp: OfflineApplication = {
          id: appId,
          user_id: userId,
          ...(validation.data as Omit<
            OfflineApplication,
            'id' | 'user_id' | 'status' | 'created_at' | 'updated_at'
          >),
          status: 'submitted',
          submitted_at: now(),
          created_at: now(),
          updated_at: now(),
        };
        offlineApplications.set(appId, newApp);
        return res.status(201).json({ success: true, data: newApp });
      }

      // Supabase mode
      const supabase = getSupabaseAdmin();
      if (!supabase) {
        return res.status(503).json({ success: false, error: 'Database client unavailable.' });
      }

      // Check for existing application
      const { data: existing } = await supabase
        .from('artist_applications')
        .select('id, status')
        .eq('user_id', userId)
        .maybeSingle();

      if (existing) {
        if (existing.status === 'submitted' || existing.status === 'under_review') {
          return res.status(409).json({
            success: false,
            error: 'You already have a pending application.',
            code: 'APPLICATION_PENDING',
          });
        }
        if (existing.status === 'approved') {
          return res.status(409).json({
            success: false,
            error: 'Your application is already approved.',
            code: 'ALREADY_APPROVED',
          });
        }
      }

      const payload = {
        user_id: userId,
        artist_name: validation.data!.artist_name,
        artist_type: validation.data!.artist_type,
        bio: validation.data!.bio,
        location: validation.data!.location,
        genres: validation.data!.genres,
        website: validation.data!.website ?? null,
        social_links: validation.data!.social_links,
        music_samples: validation.data!.music_samples,
        contact_email: validation.data!.contact_email ?? null,
        reason_for_joining: validation.data!.reason_for_joining ?? null,
        supporting_info: validation.data!.supporting_info ?? null,
        status: 'submitted' as ArtistApplicationStatus,
        submitted_at: now(),
        created_at: now(),
        updated_at: now(),
      };

      const { data: newApp, error } = await supabase
        .from('artist_applications')
        .insert(payload)
        .select()
        .single();

      if (error) {
        return res.status(400).json({ success: false, error: error.message });
      }

      return res.status(201).json({ success: true, data: newApp });
    } catch (err: any) {
      return res
        .status(500)
        .json({ success: false, error: err?.message || 'Failed to submit application.' });
    }
  }
);

// ---------------------------------------------------------------------------
// GET /api/applications/me - Get own application
// ---------------------------------------------------------------------------

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const userId = req.user.id;

    if (!isSupabaseConfigured()) {
      const app = Array.from(offlineApplications.values()).find((a) => a.user_id === userId);
      if (!app) {
        return res.status(404).json({ success: false, error: 'No application found.' });
      }
      return res.json({ success: true, data: app });
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const { data, error } = await supabase
      .from('artist_applications')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ success: false, error: error.message });
    }
    if (!data) {
      return res.status(404).json({ success: false, error: 'No application found.' });
    }

    return res.json({ success: true, data });
  } catch (err: any) {
    return res
      .status(500)
      .json({ success: false, error: err?.message || 'Failed to fetch application.' });
  }
});

// ---------------------------------------------------------------------------
// PUT /api/applications/me - Update draft or resubmit rejected
// ---------------------------------------------------------------------------

router.put('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const userId = req.user.id;
    const validation = validateApplicationBody(req.body);
    if (!validation.valid) {
      return res.status(400).json({ success: false, error: validation.error });
    }

    if (!isSupabaseConfigured()) {
      const app = Array.from(offlineApplications.values()).find((a) => a.user_id === userId);
      if (!app) {
        return res.status(404).json({ success: false, error: 'No application found.' });
      }

      if (app.status === 'submitted' || app.status === 'under_review') {
        return res.status(409).json({
          success: false,
          error: 'Cannot edit a pending application.',
          code: 'APPLICATION_PENDING',
        });
      }
      if (app.status === 'approved') {
        return res.status(409).json({
          success: false,
          error: 'Approved applications cannot be modified.',
          code: 'ALREADY_APPROVED',
        });
      }

      const updated: OfflineApplication = {
        ...app,
        ...(validation.data as Partial<OfflineApplication>),
        status: 'submitted',
        submitted_at: now(),
        updated_at: now(),
      };
      offlineApplications.set(app.id, updated);
      return res.json({ success: true, data: updated });
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const { data: existing, error: fetchErr } = await supabase
      .from('artist_applications')
      .select('id, status')
      .eq('user_id', userId)
      .maybeSingle();

    if (fetchErr) {
      return res.status(500).json({ success: false, error: fetchErr.message });
    }
    if (!existing) {
      return res.status(404).json({ success: false, error: 'No application found.' });
    }

    if (existing.status === 'submitted' || existing.status === 'under_review') {
      return res.status(409).json({
        success: false,
        error: 'Cannot edit a pending application.',
        code: 'APPLICATION_PENDING',
      });
    }
    if (existing.status === 'approved') {
      return res.status(409).json({
        success: false,
        error: 'Approved applications cannot be modified.',
        code: 'ALREADY_APPROVED',
      });
    }

    const { data: updated, error: updateErr } = await supabase
      .from('artist_applications')
      .update({
        artist_name: validation.data!.artist_name,
        artist_type: validation.data!.artist_type,
        bio: validation.data!.bio,
        location: validation.data!.location,
        genres: validation.data!.genres,
        website: validation.data!.website ?? null,
        social_links: validation.data!.social_links,
        music_samples: validation.data!.music_samples,
        contact_email: validation.data!.contact_email ?? null,
        reason_for_joining: validation.data!.reason_for_joining ?? null,
        supporting_info: validation.data!.supporting_info ?? null,
        status: 'submitted',
        submitted_at: now(),
        updated_at: now(),
      })
      .eq('id', existing.id)
      .select()
      .single();

    if (updateErr) {
      return res.status(400).json({ success: false, error: updateErr.message });
    }

    return res.json({ success: true, data: updated });
  } catch (err: any) {
    return res
      .status(500)
      .json({ success: false, error: err?.message || 'Failed to update application.' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/applications - List all (admin only)
// ---------------------------------------------------------------------------

router.get(
  '/',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const limit = Math.min(parseInt(String(req.query.limit ?? '20'), 10) || 20, 100);
      const offset = parseInt(String(req.query.offset ?? '0'), 10) || 0;
      const status = typeof req.query.status === 'string' ? req.query.status : undefined;

      const { listArtistApplications } = await import('../services/adminService');
      const result = await listArtistApplications({ status, limit, offset });

      return res.json({
        success: true,
        data: result.data,
        pagination: { total: result.total, limit, offset },
      });
    } catch (err: any) {
      return res
        .status(500)
        .json({ success: false, error: err?.message || 'Failed to list applications.' });
    }
  }
);

// ---------------------------------------------------------------------------
// GET /api/applications/:id - Get one (admin only)
// ---------------------------------------------------------------------------

router.get(
  '/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { getArtistApplication } = await import('../services/adminService');
      const appId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const app = await getArtistApplication(appId);
      return res.json({ success: true, data: app });
    } catch (err: any) {
      const status = err?.message?.includes('not found') ? 404 : 500;
      return res.status(status).json({ success: false, error: err?.message });
    }
  }
);

// ---------------------------------------------------------------------------
// PUT /api/applications/:id - Approve/reject (admin only)
// ---------------------------------------------------------------------------

router.put(
  '/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: 'Authentication required.' });
      }

      const { action, reviewNote } = req.body ?? {};
      const applicationId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

      if (action !== 'approve' && action !== 'reject') {
        return res.status(400).json({
          success: false,
          error: 'action must be "approve" or "reject".',
        });
      }

      if (action === 'reject' && (!reviewNote || typeof reviewNote !== 'string' || !reviewNote.trim())) {
        return res.status(400).json({
          success: false,
          error: 'reviewNote is required when rejecting an application.',
        });
      }

      if (action === 'approve') {
        await approveApplication(applicationId, req.user.id, reviewNote);
      } else {
        await rejectApplication(applicationId, req.user.id, reviewNote);
      }

      const { getArtistApplication } = await import('../services/adminService');
      const updated = await getArtistApplication(applicationId);
      return res.json({ success: true, data: updated });
    } catch (err: any) {
      const status = err?.message?.includes('not found') ? 404 : 500;
      return res.status(status).json({ success: false, error: err?.message });
    }
  }
);

export default router;
