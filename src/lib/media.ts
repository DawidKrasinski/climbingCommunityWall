/**
 * Supabase Storage upload validation and helpers.
 *
 * @see docs/media.md
 */

import { supabase } from '@/lib/supabase/client';
import {
  MEDIA_BUCKET,
  buildMediaStoragePath,
  isStoredMediaPath,
  resolvePublicMediaUrl,
  type MediaEntityKind,
} from './mediaPaths';

export const MEDIA_LIMITS = {
  imageMaxBytes: 8 * 1024 * 1024,
  videoMaxBytes: 50 * 1024 * 1024,
  maxFilesPerEntity: 3,
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const,
  allowedVideoTypes: ['video/mp4', 'video/webm', 'video/quicktime'] as const,
} as const;

export type MediaValidationError = 'empty' | 'too_large' | 'unsupported_type';

export interface MediaLike {
  name: string;
  size: number;
  type: string;
}

const IMAGE_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const VIDEO_EXT: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

export function isVideoMime(type: string): boolean {
  return (MEDIA_LIMITS.allowedVideoTypes as readonly string[]).includes(type);
}

/** Detect video from storage path or legacy URL (by file extension). */
export function isVideoPath(pathOrUrl: string): boolean {
  return /\.(mp4|webm|mov)(\?.*)?$/i.test(pathOrUrl);
}

/** Pure validation — unit-testable without DOM File. */
export function validateMediaFile(
  file: MediaLike | null | undefined,
  options?: { allowVideo?: boolean },
): { ok: boolean; error?: MediaValidationError } {
  const allowVideo = options?.allowVideo ?? true;
  if (!file || file.size === 0) return { ok: false, error: 'empty' };

  const isImage = (MEDIA_LIMITS.allowedImageTypes as readonly string[]).includes(file.type);
  const isVideo = allowVideo && isVideoMime(file.type);
  if (!isImage && !isVideo) return { ok: false, error: 'unsupported_type' };

  const max = isVideo ? MEDIA_LIMITS.videoMaxBytes : MEDIA_LIMITS.imageMaxBytes;
  if (file.size > max) return { ok: false, error: 'too_large' };

  return { ok: true };
}

function extForMime(type: string): string {
  return IMAGE_EXT[type] ?? VIDEO_EXT[type] ?? 'bin';
}

/** Upload validated file; returns bucket-relative path for DB storage. */
export async function uploadMediaFile(
  kind: MediaEntityKind,
  userId: string,
  file: File,
): Promise<{ path: string } | { error: MediaValidationError | 'upload_failed' }> {
  const validation = validateMediaFile(file);
  if (!validation.ok) return { error: validation.error! };

  const mediaId = crypto.randomUUID();
  const path = buildMediaStoragePath(kind, userId, mediaId, extForMime(file.type));
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });
  if (error) return { error: 'upload_failed' };

  return { path };
}

export async function uploadMediaFiles(
  kind: MediaEntityKind,
  userId: string,
  files: File[],
): Promise<{ paths: string[] } | { error: MediaValidationError | 'upload_failed' }> {
  const paths: string[] = [];
  for (const file of files) {
    const result = await uploadMediaFile(kind, userId, file);
    if ('error' in result) return { error: result.error };
    paths.push(result.path);
  }
  return { paths };
}

/** Resolve DB path or legacy URL to a browser-loadable URL. */
export function resolveMediaUrl(pathOrUrl: string): string {
  if (!isStoredMediaPath(pathOrUrl)) return pathOrUrl;
  const base = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  if (base) return resolvePublicMediaUrl(base, MEDIA_BUCKET, pathOrUrl);
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(pathOrUrl);
  return data.publicUrl;
}

/** @deprecated use uploadMediaFile — kept for compatibility */
export async function uploadMedia(
  bucket: string,
  userId: string,
  file: File,
): Promise<{ url: string } | { error: MediaValidationError | 'upload_failed' }> {
  const validation = validateMediaFile(file, { allowVideo: false });
  if (!validation.ok) return { error: validation.error! };

  const ext = extForMime(file.type);
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });
  if (error) return { error: 'upload_failed' };

  const base = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const url = base
    ? resolvePublicMediaUrl(base, bucket, path)
    : supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  return { url };
}
