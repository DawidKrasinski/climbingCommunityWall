import { describe, it, expect } from 'vitest';
import {
  partnerRequestSchema,
  climbSchema,
  reviewSchema,
  routeSchema,
  rockSchema,
  messageSchema,
  sanitizeText,
} from './schemas';

const UUID = '11111111-1111-1111-1111-111111111111';
const UUID2 = '22222222-2222-2222-2222-222222222222';

describe('partnerRequestSchema', () => {
  it('requires a title', () => {
    expect(partnerRequestSchema.safeParse({ title: '' }).success).toBe(false);
    expect(partnerRequestSchema.safeParse({ title: 'a' }).success).toBe(false); // min 2
    expect(partnerRequestSchema.safeParse({ title: 'Sport partner' }).success).toBe(true);
  });

  it('accepts a minimal valid request (only title)', () => {
    const r = partnerRequestSchema.safeParse({ title: 'Looking for belayer' });
    expect(r.success).toBe(true);
  });

  it('rejects past dates', () => {
    const r = partnerRequestSchema.safeParse({ title: 'x weekend', date: '2000-01-01' });
    expect(r.success).toBe(false);
  });

  it('rejects inverted grade ranges', () => {
    const r = partnerRequestSchema.safeParse({ title: 'proj', grade_min: '8a', grade_max: '6a' });
    expect(r.success).toBe(false);
  });

  it('rejects invalid grade format', () => {
    const r = partnerRequestSchema.safeParse({ title: 'proj', grade_min: 'hard' });
    expect(r.success).toBe(false);
  });

  it('rejects absurd group sizes', () => {
    expect(partnerRequestSchema.safeParse({ title: 'trip', group_size: 0 }).success).toBe(false);
    expect(partnerRequestSchema.safeParse({ title: 'trip', group_size: 9999 }).success).toBe(false);
    expect(partnerRequestSchema.safeParse({ title: 'trip', group_size: 4 }).success).toBe(true);
  });

  it('normalizes empty optional strings to null', () => {
    const r = partnerRequestSchema.parse({ title: 'climb', location_text: '   ', notes: '' });
    expect(r.location_text).toBeNull();
    expect(r.notes).toBeNull();
  });
});

describe('climbSchema', () => {
  it('requires a non-future date', () => {
    expect(climbSchema.safeParse({ date: '2999-01-01' }).success).toBe(false);
    expect(climbSchema.safeParse({ date: 'bad' }).success).toBe(false);
  });
});

describe('reviewSchema', () => {
  it('blocks self-review', () => {
    const r = reviewSchema.safeParse({
      reviewer_id: UUID,
      reviewee_id: UUID,
      session_id: null,
      rating: 5,
    });
    expect(r.success).toBe(false);
  });

  it('enforces rating bounds', () => {
    const base = { reviewer_id: UUID, reviewee_id: UUID2, session_id: null };
    expect(reviewSchema.safeParse({ ...base, rating: 0 }).success).toBe(false);
    expect(reviewSchema.safeParse({ ...base, rating: 6 }).success).toBe(false);
    expect(reviewSchema.safeParse({ ...base, rating: 5 }).success).toBe(true);
  });
});

describe('atlas schemas', () => {
  it('rock requires a parent area and map pin', () => {
    expect(rockSchema.safeParse({ name: 'Cracow Rock' }).success).toBe(false);
    expect(
      rockSchema.safeParse({ name: 'Cracow Rock', area_id: UUID, latitude: 50, longitude: 19 }).success,
    ).toBe(true);
  });

  it('route must belong to a rock (no orphans)', () => {
    expect(routeSchema.safeParse({ name: 'Test Route' }).success).toBe(false);
    expect(routeSchema.safeParse({ name: 'Test Route', rock_id: UUID, area_id: UUID, photo_url: 'p' }).success).toBe(
      true,
    );
    expect(
      routeSchema.safeParse({
        name: 'Test Route',
        area_id: UUID,
        rock_id: UUID2,
        photo_url: 'https://example.com/p.jpg',
      }).success,
    ).toBe(true);
  });

  it('route rejects invalid grade and absurd length', () => {
    expect(routeSchema.safeParse({ name: 'R', area_id: UUID, rock_id: UUID2, photo_url: 'p', grade: 'zzz' }).success).toBe(
      false,
    );
    expect(
      routeSchema.safeParse({ name: 'R', area_id: UUID, rock_id: UUID2, photo_url: 'p', length_m: 99999 }).success,
    ).toBe(false);
  });
});

describe('messageSchema & sanitizeText', () => {
  it('rejects empty / whitespace-only messages', () => {
    expect(messageSchema.safeParse({ body: '' }).success).toBe(false);
    expect(messageSchema.safeParse({ body: '    ' }).success).toBe(false);
  });

  it('rejects oversized payloads', () => {
    expect(messageSchema.safeParse({ body: 'x'.repeat(5000) }).success).toBe(false);
  });

  it('strips control characters', () => {
    expect(sanitizeText('hi\u0000\u0007there')).toBe('hithere');
  });

  it('passes through normal text and trims', () => {
    expect(sanitizeText('  hello world  ')).toBe('hello world');
    const r = messageSchema.parse({ body: '  hello  ' });
    expect(r.body).toBe('hello');
  });

  it('does not execute or alter injection-looking strings (treated as text)', () => {
    const payload = "'); DROP TABLE messages;--";
    const r = messageSchema.parse({ body: payload });
    expect(r.body).toBe(payload.trim());
  });
});
