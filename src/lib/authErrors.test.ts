import { describe, expect, it } from 'vitest';
import { formatAuthError, loginSchema } from './authErrors';

describe('formatAuthError', () => {
  it('uses message from Error', () => {
    expect(formatAuthError(new Error('Invalid login credentials'))).toBe('Invalid login credentials');
  });

  it('uses message from plain auth error object', () => {
    expect(formatAuthError({ message: 'Email not confirmed' })).toBe('Email not confirmed');
  });

  it('falls back when error is empty object', () => {
    expect(formatAuthError({}, 'fallback')).toBe('fallback');
  });
});

describe('loginSchema', () => {
  it('rejects marek@example without TLD', () => {
    const r = loginSchema.safeParse({ email: 'marek@example', password: 'password123' });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(formatAuthError(r.error.issues[0]?.message)).toBe('Invalid email address');
    }
  });

  it('accepts marek@example.com', () => {
    expect(
      loginSchema.safeParse({ email: 'marek@example.com', password: 'password123' }).success,
    ).toBe(true);
  });
});
