-- ============================================================================
-- Needle: Independent Music & Editorial Platform
-- Migration 005: Multi-Role RBAC, Artist Applications, Moderation,
--                Audit Logs, Suspension Enforcement & Storefront Customization
-- ============================================================================
-- Idempotent migration safe for fresh and existing Supabase databases.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Helper: detect privileged DB / service_role execution context
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_privileged_db_role()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT
    current_user IN ('postgres', 'supabase_admin', 'service_role')
    OR COALESCE(current_setting('role', true), '') IN ('service_role', 'postgres', 'supabase_admin')
    OR COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role'
    OR COALESCE((NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'), '') = 'service_role';
$$;

-- ----------------------------------------------------------------------------
-- 2. Extend profiles with moderation & suspension fields
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS suspension_reason TEXT,
  ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS suspended_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_account_status_check'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_account_status_check
      CHECK (account_status IN ('active', 'suspended', 'banned', 'deactivated'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_profiles_account_status ON public.profiles(account_status);
CREATE INDEX IF NOT EXISTS idx_profiles_is_suspended ON public.profiles(is_suspended) WHERE is_suspended = true;

-- ----------------------------------------------------------------------------
-- 3. Multi-Role RBAC Table: user_roles (server/admin managed ONLY)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('listener', 'artist', 'admin')),
  granted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT,
  UNIQUE (user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

-- ----------------------------------------------------------------------------
-- 4. Artist Applications Workflow Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.artist_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  artist_name TEXT NOT NULL CHECK (char_length(trim(artist_name)) BETWEEN 2 AND 100),
  slug TEXT,
  bio TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  genres TEXT[] NOT NULL DEFAULT '{}',
  social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
  portfolio_urls TEXT[] NOT NULL DEFAULT '{}',
  sample_audio_url TEXT,
  statement TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'submitted', 'under_review', 'approved', 'rejected', 'suspended')
  ),
  review_notes TEXT,
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_artist_applications_user_id ON public.artist_applications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_artist_applications_status ON public.artist_applications(status, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_artist_applications_active_user
  ON public.artist_applications(user_id)
  WHERE status IN ('draft', 'submitted', 'under_review', 'approved');

DROP TRIGGER IF EXISTS trg_artist_applications_updated_at ON public.artist_applications;
CREATE TRIGGER trg_artist_applications_updated_at
  BEFORE UPDATE ON public.artist_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Extend artists with moderation & storefront customization fields
-- ----------------------------------------------------------------------------
ALTER TABLE public.artists
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS suspension_reason TEXT,
  ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS suspended_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS theme_preset TEXT NOT NULL DEFAULT 'editorial',
  ADD COLUMN IF NOT EXISTS accent_color TEXT,
  ADD COLUMN IF NOT EXISTS background_color TEXT,
  ADD COLUMN IF NOT EXISTS text_color TEXT,
  ADD COLUMN IF NOT EXISTS banner_url TEXT,
  ADD COLUMN IF NOT EXISTS custom_css_vars JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS featured_album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS featured_product_id UUID,
  ADD COLUMN IF NOT EXISTS storefront_tagline TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS show_merch_tab BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_subscriptions_tab BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_community_tab BOOLEAN NOT NULL DEFAULT true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'artists_approval_status_check'
      AND conrelid = 'public.artists'::regclass
  ) THEN
    ALTER TABLE public.artists
      ADD CONSTRAINT artists_approval_status_check
      CHECK (approval_status IN ('pending', 'approved', 'rejected', 'suspended'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'artists_theme_preset_check'
      AND conrelid = 'public.artists'::regclass
  ) THEN
    ALTER TABLE public.artists
      ADD CONSTRAINT artists_theme_preset_check
      CHECK (theme_preset IN ('editorial', 'minimal', 'midnight', 'warm-analog', 'brutalist', 'custom'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_artists_approval_status ON public.artists(approval_status);
CREATE INDEX IF NOT EXISTS idx_artists_is_suspended ON public.artists(is_suspended) WHERE is_suspended = true;

-- ----------------------------------------------------------------------------
-- 6. Extend albums with visibility, PWYW, preorder & moderation fields
-- ----------------------------------------------------------------------------
ALTER TABLE public.albums
  ADD COLUMN IF NOT EXISTS visibility TEXT NOT NULL DEFAULT 'public',
  ADD COLUMN IF NOT EXISTS scheduled_publish_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cd_price NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS allow_pwyw BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS min_pwyw_price NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS is_preorder BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS preorder_release_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_moderated_hidden BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS moderation_note TEXT,
  ADD COLUMN IF NOT EXISTS moderated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS moderated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'albums_visibility_check'
      AND conrelid = 'public.albums'::regclass
  ) THEN
    ALTER TABLE public.albums
      ADD CONSTRAINT albums_visibility_check
      CHECK (visibility IN ('public', 'unpublished', 'draft', 'private', 'scheduled'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'albums_cd_price_check'
      AND conrelid = 'public.albums'::regclass
  ) THEN
    ALTER TABLE public.albums
      ADD CONSTRAINT albums_cd_price_check
      CHECK (cd_price IS NULL OR cd_price >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'albums_min_pwyw_price_check'
      AND conrelid = 'public.albums'::regclass
  ) THEN
    ALTER TABLE public.albums
      ADD CONSTRAINT albums_min_pwyw_price_check
      CHECK (min_pwyw_price IS NULL OR min_pwyw_price >= 0);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_albums_visibility ON public.albums(visibility, is_published, release_date DESC);
CREATE INDEX IF NOT EXISTS idx_albums_preorder ON public.albums(is_preorder, preorder_release_date) WHERE is_preorder = true;
CREATE INDEX IF NOT EXISTS idx_albums_moderated_hidden ON public.albums(is_moderated_hidden) WHERE is_moderated_hidden = true;

-- ----------------------------------------------------------------------------
-- 7. Admin Audit Logs, Reports & Moderation Actions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_actor_id ON public.admin_audit_logs(actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_target ON public.admin_audit_logs(target_type, target_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at ON public.admin_audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (
    target_type IN ('album', 'track', 'artist', 'product', 'comment', 'review', 'profile', 'message', 'listening_party')
  ),
  target_id UUID NOT NULL,
  reason TEXT NOT NULL CHECK (
    reason IN ('copyright', 'spam', 'harassment', 'hate_speech', 'impersonation', 'explicit_untagged', 'fraud', 'other')
  ),
  details TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'dismissed')),
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolution_notes TEXT,
  resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_reporter_id ON public.reports(reporter_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_target ON public.reports(target_type, target_id);

DROP TRIGGER IF EXISTS trg_reports_updated_at ON public.reports;
CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.moderation_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES public.reports(id) ON DELETE SET NULL,
  moderator_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_type TEXT NOT NULL CHECK (
    target_type IN ('album', 'track', 'artist', 'product', 'comment', 'review', 'profile', 'message', 'listening_party')
  ),
  target_id UUID NOT NULL,
  action_type TEXT NOT NULL CHECK (
    action_type IN (
      'warn',
      'hide_content',
      'unhide_content',
      'suspend_artist',
      'unsuspend_artist',
      'suspend_user',
      'unsuspend_user',
      'delete_comment',
      'dismiss_report'
    )
  ),
  reason TEXT NOT NULL DEFAULT '',
  expires_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_moderation_actions_target ON public.moderation_actions(target_type, target_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_moderation_actions_report_id ON public.moderation_actions(report_id);
CREATE INDEX IF NOT EXISTS idx_moderation_actions_moderator_id ON public.moderation_actions(moderator_id);

-- ----------------------------------------------------------------------------
-- 8. RBAC & Suspension Security Helper Functions (SECURITY DEFINER)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_role(target_user_id UUID, target_role TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN target_user_id IS NULL OR target_role IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.user_roles ur
      WHERE ur.user_id = target_user_id
        AND ur.role = target_role
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.is_user_suspended(target_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN target_user_id IS NULL THEN false
    ELSE COALESCE((
      SELECT (p.is_suspended OR p.account_status <> 'active')
      FROM public.profiles p
      WHERE p.id = target_user_id
    ), false)
  END;
$$;

CREATE OR REPLACE FUNCTION public.is_admin(target_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN target_user_id IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.user_roles ur
      JOIN public.profiles p ON p.id = ur.user_id
      WHERE ur.user_id = target_user_id
        AND ur.role = 'admin'
        AND p.is_suspended = false
        AND p.account_status = 'active'
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.is_approved_artist(target_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN target_user_id IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = target_user_id
        AND p.is_suspended = false
        AND p.account_status = 'active'
        AND (
          EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = target_user_id AND ur.role = 'artist'
          )
          OR EXISTS (
            SELECT 1 FROM public.artist_applications aa
            WHERE aa.user_id = target_user_id AND aa.status = 'approved'
          )
        )
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.is_artist_active(target_artist_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.artists a
    LEFT JOIN public.profiles p ON p.id = a.owner_id
    WHERE a.id = target_artist_id
      AND a.is_suspended = false
      AND a.approval_status = 'approved'
      AND (
        a.owner_id IS NULL
        OR (p.is_suspended = false AND p.account_status = 'active')
      )
  );
$$;

-- ----------------------------------------------------------------------------
-- 9. Trigger Guards Preventing Privilege Escalation on Direct Client Writes
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_db_role() OR public.is_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.is_artist IS TRUE
       OR NEW.account_status <> 'active'
       OR NEW.is_suspended IS TRUE
       OR NEW.suspension_reason IS NOT NULL
       OR NEW.suspended_at IS NOT NULL
       OR NEW.suspended_by IS NOT NULL THEN
      RAISE EXCEPTION 'Insufficient privileges to set protected profile status fields.'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.is_artist IS DISTINCT FROM OLD.is_artist
     OR NEW.account_status IS DISTINCT FROM OLD.account_status
     OR NEW.is_suspended IS DISTINCT FROM OLD.is_suspended
     OR NEW.suspension_reason IS DISTINCT FROM OLD.suspension_reason
     OR NEW.suspended_at IS DISTINCT FROM OLD.suspended_at
     OR NEW.suspended_by IS DISTINCT FROM OLD.suspended_by THEN
    RAISE EXCEPTION 'Insufficient privileges to modify protected profile status fields.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_protect_privileged ON public.profiles;
CREATE TRIGGER trg_profiles_protect_privileged
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_privileged_fields();

CREATE OR REPLACE FUNCTION public.protect_artist_privileged_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_db_role() OR public.is_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.is_suspended IS TRUE
       OR NEW.approval_status <> 'approved'
       OR NEW.is_sample IS TRUE
       OR NOT public.is_approved_artist(auth.uid()) THEN
      RAISE EXCEPTION 'Only approved, non-suspended artists can create an artist storefront.'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id
     OR NEW.approval_status IS DISTINCT FROM OLD.approval_status
     OR NEW.is_suspended IS DISTINCT FROM OLD.is_suspended
     OR NEW.suspension_reason IS DISTINCT FROM OLD.suspension_reason
     OR NEW.suspended_at IS DISTINCT FROM OLD.suspended_at
     OR NEW.suspended_by IS DISTINCT FROM OLD.suspended_by
     OR NEW.is_sample IS DISTINCT FROM OLD.is_sample THEN
    RAISE EXCEPTION 'Insufficient privileges to modify protected artist moderation fields.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_artists_protect_privileged ON public.artists;
CREATE TRIGGER trg_artists_protect_privileged
  BEFORE INSERT OR UPDATE ON public.artists
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_artist_privileged_fields();

CREATE OR REPLACE FUNCTION public.protect_artist_application_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_db_role() OR public.is_admin(auth.uid()) THEN
    IF NEW.status = 'submitted' AND NEW.submitted_at IS NULL THEN
      NEW.submitted_at = now();
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status NOT IN ('draft', 'submitted')
       OR NEW.review_notes IS NOT NULL
       OR NEW.rejection_reason IS NOT NULL
       OR NEW.reviewed_by IS NOT NULL
       OR NEW.reviewed_at IS NOT NULL THEN
      RAISE EXCEPTION 'Applicants cannot set review or approval fields.'
        USING ERRCODE = '42501';
    END IF;
    IF NEW.status = 'submitted' AND NEW.submitted_at IS NULL THEN
      NEW.submitted_at = now();
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.status NOT IN ('draft', 'submitted', 'rejected') THEN
    RAISE EXCEPTION 'Applications under review, approved, or suspended cannot be edited directly.'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.status NOT IN ('draft', 'submitted')
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.review_notes IS DISTINCT FROM OLD.review_notes
     OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
     OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
     OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at THEN
    RAISE EXCEPTION 'Applicants cannot self-approve or alter review fields.'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.status = 'submitted' AND (OLD.status <> 'submitted' OR NEW.submitted_at IS NULL) THEN
    NEW.submitted_at = now();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_artist_applications_protect ON public.artist_applications;
CREATE TRIGGER trg_artist_applications_protect
  BEFORE INSERT OR UPDATE ON public.artist_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_artist_application_fields();

CREATE OR REPLACE FUNCTION public.protect_album_privileged_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_db_role() OR public.is_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF NOT public.is_artist_active(NEW.artist_id) THEN
    RAISE EXCEPTION 'Suspended or unapproved artists cannot create or publish releases.'
      USING ERRCODE = '42501';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.is_featured IS TRUE
       OR NEW.is_moderated_hidden IS TRUE
       OR NEW.is_sample IS TRUE
       OR NEW.moderation_note IS NOT NULL
       OR NEW.moderated_at IS NOT NULL
       OR NEW.moderated_by IS NOT NULL THEN
      RAISE EXCEPTION 'Insufficient privileges to set editorial or moderation fields.'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.is_featured IS DISTINCT FROM OLD.is_featured
     OR NEW.is_moderated_hidden IS DISTINCT FROM OLD.is_moderated_hidden
     OR NEW.is_sample IS DISTINCT FROM OLD.is_sample
     OR NEW.moderation_note IS DISTINCT FROM OLD.moderation_note
     OR NEW.moderated_at IS DISTINCT FROM OLD.moderated_at
     OR NEW.moderated_by IS DISTINCT FROM OLD.moderated_by THEN
    RAISE EXCEPTION 'Insufficient privileges to modify editorial or moderation fields.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_albums_protect_privileged ON public.albums;
CREATE TRIGGER trg_albums_protect_privileged
  BEFORE INSERT OR UPDATE ON public.albums
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_album_privileged_fields();

-- ----------------------------------------------------------------------------
-- 10. Harden handle_new_user() and backfill existing roles
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  base_username TEXT;
  candidate_username TEXT;
  resolved_display_name TEXT;
  resolved_avatar TEXT;
BEGIN
  base_username := regexp_replace(
    lower(
      COALESCE(
        NULLIF(trim(NEW.raw_user_meta_data->>'username'), ''),
        split_part(COALESCE(NEW.email, 'listener'), '@', 1)
      )
    ),
    '[^a-z0-9_-]',
    '',
    'g'
  );

  IF base_username IS NULL OR char_length(base_username) < 2 THEN
    base_username := 'listener';
  END IF;

  candidate_username := base_username;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = candidate_username) THEN
    candidate_username := base_username || '_' || substr(replace(NEW.id::text, '-', ''), 1, 6);
  END IF;

  resolved_display_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'display_name'), ''),
    NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
    candidate_username
  );

  resolved_avatar := NULLIF(trim(NEW.raw_user_meta_data->>'avatar_url'), '');

  -- Always start as non-artist listener; artist elevation requires approved application or admin grant
  INSERT INTO public.profiles (
    id,
    username,
    display_name,
    avatar_url,
    is_artist
  )
  VALUES (
    NEW.id,
    candidate_username,
    resolved_display_name,
    resolved_avatar,
    false
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role, notes)
  VALUES (NEW.id, 'listener', 'Default signup role')
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.user_collections (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.carts (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Backfill roles for any pre-existing profiles
INSERT INTO public.user_roles (user_id, role, notes)
SELECT id, 'listener', 'Backfilled default listener role'
FROM public.profiles
ON CONFLICT (user_id, role) DO NOTHING;

INSERT INTO public.user_roles (user_id, role, notes)
SELECT DISTINCT p.id, 'artist', 'Backfilled legacy approved artist role'
FROM public.profiles p
WHERE p.is_artist = true
   OR EXISTS (SELECT 1 FROM public.artists a WHERE a.owner_id = p.id AND a.is_suspended = false)
ON CONFLICT (user_id, role) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 11. RLS Policies & Grants for RBAC, Applications, Audits, Reports & Existing Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artist_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_actions ENABLE ROW LEVEL SECURITY;

-- Grants on new tables
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.artist_applications TO authenticated;
GRANT SELECT, INSERT ON public.admin_audit_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.reports TO authenticated;
GRANT SELECT, INSERT ON public.moderation_actions TO authenticated;

GRANT ALL PRIVILEGES ON
  public.user_roles,
  public.artist_applications,
  public.admin_audit_logs,
  public.reports,
  public.moderation_actions
TO service_role;

GRANT EXECUTE ON FUNCTION
  public.is_privileged_db_role(),
  public.has_role(UUID, TEXT),
  public.is_user_suspended(UUID),
  public.is_admin(UUID),
  public.is_approved_artist(UUID),
  public.is_artist_active(UUID)
TO anon, authenticated, service_role;

-- user_roles RLS: users read own roles; admins read all; NO client insert/update/delete
DROP POLICY IF EXISTS "user_roles_select_own_or_admin" ON public.user_roles;
CREATE POLICY "user_roles_select_own_or_admin"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

-- artist_applications RLS
DROP POLICY IF EXISTS "artist_applications_select_own_or_admin" ON public.artist_applications;
CREATE POLICY "artist_applications_select_own_or_admin"
  ON public.artist_applications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "artist_applications_insert_own" ON public.artist_applications;
CREATE POLICY "artist_applications_insert_own"
  ON public.artist_applications FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND NOT public.is_user_suspended(auth.uid())
    AND status IN ('draft', 'submitted')
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND review_notes IS NULL
    AND rejection_reason IS NULL
  );

DROP POLICY IF EXISTS "artist_applications_update_own_or_admin" ON public.artist_applications;
CREATE POLICY "artist_applications_update_own_or_admin"
  ON public.artist_applications FOR UPDATE
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR (
      auth.uid() = user_id
      AND NOT public.is_user_suspended(auth.uid())
      AND status IN ('draft', 'submitted', 'rejected')
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR (
      auth.uid() = user_id
      AND NOT public.is_user_suspended(auth.uid())
      AND status IN ('draft', 'submitted')
    )
  );

DROP POLICY IF EXISTS "artist_applications_delete_own_draft_or_admin" ON public.artist_applications;
CREATE POLICY "artist_applications_delete_own_draft_or_admin"
  ON public.artist_applications FOR DELETE
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR (auth.uid() = user_id AND status = 'draft')
  );

-- admin_audit_logs RLS: strictly admin only
DROP POLICY IF EXISTS "admin_audit_logs_select_admin" ON public.admin_audit_logs;
CREATE POLICY "admin_audit_logs_select_admin"
  ON public.admin_audit_logs FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "admin_audit_logs_insert_admin" ON public.admin_audit_logs;
CREATE POLICY "admin_audit_logs_insert_admin"
  ON public.admin_audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

-- reports RLS
DROP POLICY IF EXISTS "reports_select_own_or_admin" ON public.reports;
CREATE POLICY "reports_select_own_or_admin"
  ON public.reports FOR SELECT
  TO authenticated
  USING (auth.uid() = reporter_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "reports_insert_own" ON public.reports;
CREATE POLICY "reports_insert_own"
  ON public.reports FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = reporter_id
    AND NOT public.is_user_suspended(auth.uid())
    AND status = 'open'
    AND assigned_to IS NULL
    AND resolved_by IS NULL
    AND resolved_at IS NULL
  );

DROP POLICY IF EXISTS "reports_update_admin" ON public.reports;
CREATE POLICY "reports_update_admin"
  ON public.reports FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- moderation_actions RLS: strictly admin only
DROP POLICY IF EXISTS "moderation_actions_select_admin" ON public.moderation_actions;
CREATE POLICY "moderation_actions_select_admin"
  ON public.moderation_actions FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "moderation_actions_insert_admin" ON public.moderation_actions;
CREATE POLICY "moderation_actions_insert_admin"
  ON public.moderation_actions FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

-- Update RLS on profiles: prevent self-escalation and allow admin moderation
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = id
    AND is_artist = false
    AND account_status = 'active'
    AND is_suspended = false
    AND suspension_reason IS NULL
    AND suspended_at IS NULL
    AND suspended_by IS NULL
  );

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = id OR public.is_admin(auth.uid()));

-- Update RLS on artists: require approved, non-suspended artist (or admin)
DROP POLICY IF EXISTS "artists_select_public" ON public.artists;
DROP POLICY IF EXISTS "artists_select_active_or_owner_or_admin" ON public.artists;
CREATE POLICY "artists_select_active_or_owner_or_admin"
  ON public.artists FOR SELECT
  USING (
    (is_suspended = false AND approval_status = 'approved')
    OR owner_id = auth.uid()
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "artists_insert_owner" ON public.artists;
CREATE POLICY "artists_insert_owner"
  ON public.artists FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin(auth.uid())
    OR (
      auth.uid() IS NOT NULL
      AND owner_id = auth.uid()
      AND NOT public.is_user_suspended(auth.uid())
      AND public.is_approved_artist(auth.uid())
      AND is_suspended = false
      AND approval_status = 'approved'
      AND is_sample = false
    )
  );

DROP POLICY IF EXISTS "artists_update_owner" ON public.artists;
DROP POLICY IF EXISTS "artists_update_owner_or_admin" ON public.artists;
CREATE POLICY "artists_update_owner_or_admin"
  ON public.artists FOR UPDATE
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR (
      owner_id = auth.uid()
      AND is_suspended = false
      AND NOT public.is_user_suspended(auth.uid())
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR (
      owner_id = auth.uid()
      AND is_suspended = false
      AND NOT public.is_user_suspended(auth.uid())
    )
  );

-- Update RLS on albums: suspended artists cannot publish, hidden albums blocked from public
DROP POLICY IF EXISTS "albums_select_published_or_owner" ON public.albums;
CREATE POLICY "albums_select_published_or_owner"
  ON public.albums FOR SELECT
  USING (
    (
      is_published = true
      AND is_moderated_hidden = false
      AND (
        visibility = 'public'
        OR (visibility = 'scheduled' AND scheduled_publish_at IS NOT NULL AND scheduled_publish_at <= now())
      )
      AND public.is_artist_active(albums.artist_id)
    )
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = albums.artist_id AND a.owner_id = auth.uid()
    )
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "albums_insert_owner" ON public.albums;
CREATE POLICY "albums_insert_owner"
  ON public.albums FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = albums.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  );

DROP POLICY IF EXISTS "albums_update_owner" ON public.albums;
CREATE POLICY "albums_update_owner"
  ON public.albums FOR UPDATE
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = albums.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = albums.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  );

-- Update RLS on tracks & announcements to respect album visibility & artist suspension
DROP POLICY IF EXISTS "tracks_select_published_or_owner" ON public.tracks;
CREATE POLICY "tracks_select_published_or_owner"
  ON public.tracks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.albums al
      WHERE al.id = tracks.album_id
        AND (
          (
            al.is_published = true
            AND al.is_moderated_hidden = false
            AND (
              al.visibility = 'public'
              OR (al.visibility = 'scheduled' AND al.scheduled_publish_at IS NOT NULL AND al.scheduled_publish_at <= now())
            )
            AND public.is_artist_active(al.artist_id)
          )
          OR EXISTS (
            SELECT 1 FROM public.artists a
            WHERE a.id = al.artist_id AND a.owner_id = auth.uid()
          )
          OR public.is_admin(auth.uid())
        )
    )
  );

DROP POLICY IF EXISTS "tracks_insert_owner" ON public.tracks;
CREATE POLICY "tracks_insert_owner"
  ON public.tracks FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.albums al
      JOIN public.artists a ON a.id = al.artist_id
      WHERE al.id = tracks.album_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  );

DROP POLICY IF EXISTS "tracks_update_owner" ON public.tracks;
CREATE POLICY "tracks_update_owner"
  ON public.tracks FOR UPDATE
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.albums al
      JOIN public.artists a ON a.id = al.artist_id
      WHERE al.id = tracks.album_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.albums al
      JOIN public.artists a ON a.id = al.artist_id
      WHERE al.id = tracks.album_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  );

DROP POLICY IF EXISTS "announcements_insert_artist_owner" ON public.announcements;
CREATE POLICY "announcements_insert_artist_owner"
  ON public.announcements FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = author_id
    AND EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = announcements.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  );

DROP POLICY IF EXISTS "announcements_update_artist_owner" ON public.announcements;
CREATE POLICY "announcements_update_artist_owner"
  ON public.announcements FOR UPDATE
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR (
      auth.uid() = author_id
      AND EXISTS (
        SELECT 1 FROM public.artists a
        WHERE a.id = announcements.artist_id
          AND a.owner_id = auth.uid()
          AND public.is_artist_active(a.id)
      )
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR (
      auth.uid() = author_id
      AND EXISTS (
        SELECT 1 FROM public.artists a
        WHERE a.id = announcements.artist_id
          AND a.owner_id = auth.uid()
          AND public.is_artist_active(a.id)
      )
    )
  );
