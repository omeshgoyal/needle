-- ============================================================================
-- Needle: Independent Music & Editorial Platform
-- Migration 003: Supabase Storage Buckets & Owner-Scoped Policies
-- ============================================================================

-- 1. Create / update public storage buckets with size and MIME restrictions
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'avatars',
    'avatars',
    true,
    5242880, -- 5 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'artist-images',
    'artist-images',
    true,
    5242880, -- 5 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'album-artwork',
    'album-artwork',
    true,
    5242880, -- 5 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'audio-previews',
    'audio-previews',
    true,
    26214400, -- 25 MB
    ARRAY[
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/x-wav',
      'audio/ogg',
      'audio/flac',
      'audio/aac',
      'audio/mp4',
      'audio/webm'
    ]
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ----------------------------------------------------------------------------
-- 2. Storage Object RLS Policies
--    Folder convention: <auth.uid()>/<filename>
--    (storage.foldername(name))[1] = auth.uid()::text
-- ----------------------------------------------------------------------------

-- Public read access for all four media buckets
DROP POLICY IF EXISTS "needle_media_public_read" ON storage.objects;
CREATE POLICY "needle_media_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('avatars', 'artist-images', 'album-artwork', 'audio-previews'));

-- Owner-scoped INSERT
DROP POLICY IF EXISTS "needle_media_owner_insert" ON storage.objects;
CREATE POLICY "needle_media_owner_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('avatars', 'artist-images', 'album-artwork', 'audio-previews')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Owner-scoped UPDATE
DROP POLICY IF EXISTS "needle_media_owner_update" ON storage.objects;
CREATE POLICY "needle_media_owner_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('avatars', 'artist-images', 'album-artwork', 'audio-previews')
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id IN ('avatars', 'artist-images', 'album-artwork', 'audio-previews')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Owner-scoped DELETE
DROP POLICY IF EXISTS "needle_media_owner_delete" ON storage.objects;
CREATE POLICY "needle_media_owner_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('avatars', 'artist-images', 'album-artwork', 'audio-previews')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
