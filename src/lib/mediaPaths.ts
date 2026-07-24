/**
 * Bucket-relative media paths and public URL resolution.
 *
 * @see docs/media.md
 */

/** Supabase Storage bucket for user-uploaded media. */
export const MEDIA_BUCKET = 'media';

export type MediaEntityKind =
  | 'post'
  | 'rock'
  | 'route'
  | 'session'
  | 'event'
  | 'partner_request'
  | 'credential'
  | 'training';

/** Relative path inside the storage bucket — this is what we persist in the database. */
export function buildMediaStoragePath(
  kind: MediaEntityKind,
  userId: string,
  mediaId: string,
  ext: string,
): string {
  const safeExt = ext.replace(/[^a-z0-9]/gi, '').slice(0, 8).toLowerCase() || 'bin';
  return `${kind}/${userId}/${mediaId}.${safeExt}`;
}

/** Build a public URL for a stored path (Supabase public bucket). */
export function resolvePublicMediaUrl(supabaseUrl: string, bucket: string, path: string): string {
  const base = supabaseUrl.replace(/\/$/, '');
  const clean = path.replace(/^\/+/, '');
  return `${base}/storage/v1/object/public/${bucket}/${clean}`;
}

/** True when value is a bucket-relative path, not a legacy http/data URL. */
export function isStoredMediaPath(value: string): boolean {
  return !value.startsWith('http://') && !value.startsWith('https://') && !value.startsWith('data:');
}

/** Merge kept paths with newly uploaded ones, capped by maxFiles. */
export function mergeMediaPaths(existing: string[], uploaded: string[], maxFiles: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of [...existing, ...uploaded]) {
    if (seen.has(p) || out.length >= maxFiles) continue;
    seen.add(p);
    out.push(p);
  }
  return out;
}
