import { describe, it, expect } from 'vitest';
import {
  MEDIA_BUCKET,
  buildMediaStoragePath,
  resolvePublicMediaUrl,
  isStoredMediaPath,
  mergeMediaPaths,
} from './mediaPaths';

describe('buildMediaStoragePath', () => {
  it('builds a stable folder hierarchy: kind / userId / fileId.ext', () => {
    expect(buildMediaStoragePath('post', 'user-1', 'abc-123', 'jpg')).toBe('post/user-1/abc-123.jpg');
    expect(buildMediaStoragePath('route', 'user-2', 'rid', 'webp')).toBe('route/user-2/rid.webp');
  });

  it('sanitizes dangerous extensions', () => {
    expect(buildMediaStoragePath('rock', 'u', 'id', '../../../exe')).toBe('rock/u/id.exe');
    expect(buildMediaStoragePath('event', 'u', 'id', '')).toBe('event/u/id.bin');
  });
});

describe('resolvePublicMediaUrl', () => {
  it('builds supabase public object URL from bucket path', () => {
    const url = resolvePublicMediaUrl(
      'https://xyz.supabase.co',
      MEDIA_BUCKET,
      'post/user-1/file.jpg',
    );
    expect(url).toBe('https://xyz.supabase.co/storage/v1/object/public/media/post/user-1/file.jpg');
  });

  it('strips trailing slash from base URL', () => {
    const url = resolvePublicMediaUrl('https://xyz.supabase.co/', MEDIA_BUCKET, 'a/b.png');
    expect(url).toBe('https://xyz.supabase.co/storage/v1/object/public/media/a/b.png');
  });
});

describe('isStoredMediaPath', () => {
  it('detects storage paths vs legacy absolute URLs', () => {
    expect(isStoredMediaPath('post/u/id.jpg')).toBe(true);
    expect(isStoredMediaPath('https://cdn.example.com/a.jpg')).toBe(false);
    expect(isStoredMediaPath('data:image/png;base64,abc')).toBe(false);
  });
});

describe('mergeMediaPaths', () => {
  it('merges existing paths with new uploads and respects max', () => {
    expect(mergeMediaPaths(['a.jpg'], ['b.jpg'], 3)).toEqual(['a.jpg', 'b.jpg']);
    expect(mergeMediaPaths(['a.jpg', 'b.jpg'], ['c.jpg', 'd.jpg'], 3)).toEqual(['a.jpg', 'b.jpg', 'c.jpg']);
  });

  it('deduplicates paths', () => {
    expect(mergeMediaPaths(['a.jpg'], ['a.jpg', 'b.jpg'], 5)).toEqual(['a.jpg', 'b.jpg']);
  });
});
