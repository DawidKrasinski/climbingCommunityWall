import { describe, expect, it } from 'vitest';
import { visibleCredentialMediaUrls } from './credentialMedia';
import type { VerificationStatus } from '@/lib/supabase/database.types';

describe('visibleCredentialMediaUrls', () => {
  const urls = ['https://example.com/cert.jpg'];

  it('returns no urls when unverified', () => {
    expect(visibleCredentialMediaUrls('unverified', urls)).toEqual([]);
  });

  it('returns urls when community or verified', () => {
    expect(visibleCredentialMediaUrls('community', urls)).toEqual(urls);
    expect(visibleCredentialMediaUrls('verified', urls)).toEqual(urls);
  });

  it('returns empty when there are no attachments', () => {
    (['unverified', 'community', 'verified'] as VerificationStatus[]).forEach((status) => {
      expect(visibleCredentialMediaUrls(status, [])).toEqual([]);
    });
  });
});
