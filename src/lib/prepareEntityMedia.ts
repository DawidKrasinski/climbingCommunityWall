/**
 * Form submit helper: upload pending files then merge paths for DB insert.
 *
 * @see docs/media.md
 */

import { toast } from 'sonner';
import { uploadMediaFiles } from '@/lib/media';
import { mergeMediaPaths } from '@/lib/mediaPaths';
import type { MediaEntityKind } from '@/lib/mediaPaths';
import { MEDIA_LIMITS } from '@/lib/media';

const UPLOAD_ERROR_KEYS: Record<string, string> = {
  empty: 'media.error.empty',
  too_large: 'media.error.tooLarge',
  unsupported_type: 'media.error.unsupported',
  upload_failed: 'media.error.uploadFailed',
};

/** Upload pending files and merge with kept existing paths. */
export async function prepareEntityMediaPaths(
  kind: MediaEntityKind,
  userId: string,
  pendingFiles: File[],
  existingPaths: string[],
  t: (key: string) => string,
): Promise<string[] | null> {
  if (pendingFiles.length === 0) return existingPaths;

  const uploaded = await uploadMediaFiles(kind, userId, pendingFiles);
  if ('error' in uploaded) {
    toast.error(t(UPLOAD_ERROR_KEYS[uploaded.error] ?? 'media.error.uploadFailed'));
    return null;
  }

  return mergeMediaPaths(existingPaths, uploaded.paths, MEDIA_LIMITS.maxFilesPerEntity);
}
