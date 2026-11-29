import path from 'path';
import { Router, Request, Response, NextFunction } from 'express';
import multer, { MulterError } from 'multer';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import {
  getSupabaseAdmin,
  getSupabaseForToken,
  isSupabaseConfigured,
} from '../lib/supabase';

const router = Router();

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB

const ALLOWED_IMAGE_BUCKETS = ['avatars', 'artist-images', 'album-artwork', 'product-images'] as const;
type ImageBucket = (typeof ALLOWED_IMAGE_BUCKETS)[number];

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/flac',
  'audio/aac',
  'audio/mp4',
  'audio/webm',
  'audio/x-wav',
]);

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/flac': 'flac',
  'audio/aac': 'aac',
  'audio/mp4': 'm4a',
  'audio/webm': 'webm',
};

function normalizeMimeType(rawMime: string | undefined): string {
  if (!rawMime) return '';
  return rawMime.split(';')[0].trim().toLowerCase();
}

function sanitizeFilename(originalName: string | undefined, mimeType: string): string {
  const base = path.basename(originalName || 'upload');
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^[_.-]+/, '');

  if (cleaned && cleaned.includes('.')) {
    return cleaned.slice(0, 120);
  }

  const ext = MIME_TO_EXT[mimeType] || 'bin';
  const stem = cleaned ? cleaned.slice(0, 100) : 'file';
  return `${stem}.${ext}`;
}

function createMulterMiddleware(maxBytes: number, maxLabel: string) {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxBytes,
      files: 1,
    },
  }).any();

  return (req: Request, res: Response, next: NextFunction): void => {
    upload(req, res, (err: unknown) => {
      if (err) {
        if (err instanceof MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            res.status(400).json({
              success: false,
              error: `File is too large. Maximum allowed size is ${maxLabel}.`,
            });
            return;
          }
          res.status(400).json({
            success: false,
            error: `Upload error: ${err.message}`,
          });
          return;
        }
        const message = err instanceof Error ? err.message : 'Invalid multipart upload.';
        res.status(400).json({
          success: false,
          error: message,
        });
        return;
      }
      next();
    });
  };
}

function extractUploadedFile(req: Request): Express.Multer.File | undefined {
  if (req.file) return req.file;
  if (Array.isArray(req.files) && req.files.length > 0) {
    return req.files[0];
  }
  return undefined;
}

function resolveImageBucket(req: Request): { bucket?: ImageBucket; error?: string } {
  const queryBucket =
    typeof req.query.bucket === 'string' ? req.query.bucket.trim() : undefined;
  const bodyBucket =
    typeof req.body?.bucket === 'string' ? req.body.bucket.trim() : undefined;
  const typeHint =
    typeof req.body?.type === 'string' ? req.body.type.trim().toLowerCase() : undefined;

  const candidate =
    queryBucket ||
    bodyBucket ||
    (typeHint === 'avatar' ? 'avatars' : typeHint === 'artist' ? 'artist-images' : 'album-artwork');

  if (!ALLOWED_IMAGE_BUCKETS.includes(candidate as ImageBucket)) {
    return {
      error: `Invalid storage bucket "${candidate}". Allowed buckets: ${ALLOWED_IMAGE_BUCKETS.join(', ')}.`,
    };
  }

  return { bucket: candidate as ImageBucket };
}

async function handleImageUpload(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required.' });
      return;
    }

    const { bucket, error: bucketError } = resolveImageBucket(req);
    if (bucketError || !bucket) {
      res.status(400).json({ success: false, error: bucketError || 'Invalid bucket.' });
      return;
    }

    const file = extractUploadedFile(req);
    if (!file) {
      res.status(400).json({
        success: false,
        error: 'No image file provided. Send a multipart form-data field named "file".',
      });
      return;
    }

    const mime = normalizeMimeType(file.mimetype);
    if (!ALLOWED_IMAGE_MIMES.has(mime)) {
      res.status(400).json({
        success: false,
        error: `Unsupported image type "${file.mimetype}". Allowed types: JPEG, PNG, WebP, GIF.`,
      });
      return;
    }

    if (file.size > MAX_IMAGE_BYTES || file.buffer.byteLength > MAX_IMAGE_BYTES) {
      res.status(400).json({
        success: false,
        error: 'Image file exceeds the 5 MB size limit.',
      });
      return;
    }

    const safeName = sanitizeFilename(file.originalname, mime);
    const objectPath = `${req.user.id}/${Date.now()}-${safeName}`;

    if (!isSupabaseConfigured()) {
      const dataUri = `data:${mime};base64,${file.buffer.toString('base64')}`;
      res.json({
        success: true,
        url: dataUri,
        publicUrl: dataUri,
        bucket,
        path: objectPath,
        mimeType: mime,
        size: file.size,
        isLocalFallback: true,
        storageMode: 'local-fallback',
      });
      return;
    }

    const client = getSupabaseForToken(req.user.accessToken) || getSupabaseAdmin();
    if (!client) {
      res.status(503).json({
        success: false,
        error: 'Storage client is unavailable.',
      });
      return;
    }

    const { error: uploadError } = await client.storage
      .from(bucket)
      .upload(objectPath, file.buffer, {
        contentType: mime,
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      res.status(400).json({
        success: false,
        error: uploadError.message || 'Failed to upload image to Supabase Storage.',
      });
      return;
    }

    const { data: publicData } = client.storage.from(bucket).getPublicUrl(objectPath);
    if (!publicData?.publicUrl) {
      res.status(500).json({
        success: false,
        error: 'Image uploaded but failed to resolve public URL.',
      });
      return;
    }

    res.json({
      success: true,
      url: publicData.publicUrl,
      publicUrl: publicData.publicUrl,
      bucket,
      path: objectPath,
      mimeType: mime,
      size: file.size,
      isLocalFallback: false,
      storageMode: 'supabase',
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to process image upload.',
    });
  }
}

async function handleAudioUpload(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required.' });
      return;
    }

    const file = extractUploadedFile(req);
    if (!file) {
      res.status(400).json({
        success: false,
        error: 'No audio file provided. Send a multipart form-data field named "file".',
      });
      return;
    }

    const mime = normalizeMimeType(file.mimetype);
    if (!ALLOWED_AUDIO_MIMES.has(mime)) {
      res.status(400).json({
        success: false,
        error: `Unsupported audio type "${file.mimetype}". Allowed types: MP3, WAV, OGG, FLAC, AAC, MP4, WebM.`,
      });
      return;
    }

    if (file.size > MAX_AUDIO_BYTES || file.buffer.byteLength > MAX_AUDIO_BYTES) {
      res.status(400).json({
        success: false,
        error: 'Audio file exceeds the 25 MB size limit.',
      });
      return;
    }

    const bucket = 'audio-previews';
    const safeName = sanitizeFilename(file.originalname, mime);
    const objectPath = `${req.user.id}/${Date.now()}-${safeName}`;

    if (!isSupabaseConfigured()) {
      const dataUri = `data:${mime};base64,${file.buffer.toString('base64')}`;
      res.json({
        success: true,
        url: dataUri,
        publicUrl: dataUri,
        bucket,
        path: objectPath,
        mimeType: mime,
        size: file.size,
        isLocalFallback: true,
        storageMode: 'local-fallback',
      });
      return;
    }

    const client = getSupabaseForToken(req.user.accessToken) || getSupabaseAdmin();
    if (!client) {
      res.status(503).json({
        success: false,
        error: 'Storage client is unavailable.',
      });
      return;
    }

    const { error: uploadError } = await client.storage
      .from(bucket)
      .upload(objectPath, file.buffer, {
        contentType: mime,
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      res.status(400).json({
        success: false,
        error: uploadError.message || 'Failed to upload audio to Supabase Storage.',
      });
      return;
    }

    const { data: publicData } = client.storage.from(bucket).getPublicUrl(objectPath);
    if (!publicData?.publicUrl) {
      res.status(500).json({
        success: false,
        error: 'Audio uploaded but failed to resolve public URL.',
      });
      return;
    }

    res.json({
      success: true,
      url: publicData.publicUrl,
      publicUrl: publicData.publicUrl,
      bucket,
      path: objectPath,
      mimeType: mime,
      size: file.size,
      isLocalFallback: false,
      storageMode: 'supabase',
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to process audio upload.',
    });
  }
}

const imageUploadMiddleware = createMulterMiddleware(MAX_IMAGE_BYTES, '5 MB');
const audioUploadMiddleware = createMulterMiddleware(MAX_AUDIO_BYTES, '25 MB');

// POST /api/uploads/image
router.post('/image', requireAuth, imageUploadMiddleware, handleImageUpload);

// POST /api/uploads/audio
router.post('/audio', requireAuth, audioUploadMiddleware, handleAudioUpload);

// Convenience alias for avatar uploads hitting /api/uploads directly
router.post('/', requireAuth, imageUploadMiddleware, handleImageUpload);

export default router;
