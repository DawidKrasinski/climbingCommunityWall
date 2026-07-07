import { describe, it, expect } from 'vitest';
import { validateMediaFile, MEDIA_LIMITS, isVideoMime, isVideoPath } from './media';

describe('validateMediaFile', () => {
  it('rejects empty / missing files', () => {
    expect(validateMediaFile(null).error).toBe('empty');
    expect(validateMediaFile({ name: 'a.png', size: 0, type: 'image/png' }).error).toBe('empty');
  });

  it('rejects images over the image size limit', () => {
    expect(
      validateMediaFile({ name: 'big.png', size: MEDIA_LIMITS.imageMaxBytes + 1, type: 'image/png' })
        .error,
    ).toBe('too_large');
  });

  it('rejects videos over the video size limit', () => {
    expect(
      validateMediaFile({ name: 'big.mp4', size: MEDIA_LIMITS.videoMaxBytes + 1, type: 'video/mp4' })
        .error,
    ).toBe('too_large');
  });

  it('rejects unsupported / spoofed types', () => {
    expect(
      validateMediaFile({ name: 'evil.exe', size: 100, type: 'application/x-msdownload' }).error,
    ).toBe('unsupported_type');
    expect(validateMediaFile({ name: 'script.svg', size: 100, type: 'image/svg+xml' }).error).toBe(
      'unsupported_type',
    );
  });

  it('accepts supported images within limits', () => {
    expect(validateMediaFile({ name: 'p.jpg', size: 1024, type: 'image/jpeg' }).ok).toBe(true);
    expect(validateMediaFile({ name: 'p.webp', size: 1024, type: 'image/webp' }).ok).toBe(true);
  });

  it('accepts supported videos when allowed', () => {
    expect(validateMediaFile({ name: 'v.mp4', size: 1024, type: 'video/mp4' }).ok).toBe(true);
    expect(validateMediaFile({ name: 'v.webm', size: 1024, type: 'video/webm' }).ok).toBe(true);
  });

  it('rejects video when allowVideo is false', () => {
    expect(validateMediaFile({ name: 'v.mp4', size: 1024, type: 'video/mp4' }, { allowVideo: false }).error).toBe(
      'unsupported_type',
    );
  });
});

describe('isVideoMime', () => {
  it('detects video mime types', () => {
    expect(isVideoMime('video/mp4')).toBe(true);
    expect(isVideoMime('image/jpeg')).toBe(false);
  });
});

describe('isVideoPath', () => {
  it('detects video paths and URLs by extension', () => {
    expect(isVideoPath('post/u/id.mp4')).toBe(true);
    expect(isVideoPath('post/u/id.webm')).toBe(true);
    expect(isVideoPath('post/u/id.mov')).toBe(true);
    expect(isVideoPath('https://cdn.example.com/v.mp4')).toBe(true);
    expect(isVideoPath('post/u/id.jpg')).toBe(false);
  });
});
