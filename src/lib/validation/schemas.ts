/**
 * Zod schemas for create/edit forms across features.
 * Shared field limits in {@link LIMITS}; grades/dates validated via lib helpers.
 */

import { z } from 'zod';
import { isValidGrade, isValidGradeRange } from './grades';
import { isValidScheduleDate, isValidLogDate, isValidIsoDate } from './dates';

// ── Shared field limits ─────────────────────────────────────────────────────
export const LIMITS = {
  title: 120,
  shortText: 200,
  longText: 4000,
  message: 4000,
  name: 80,
  location: 160,
  maxGroupSize: 50,
  maxTags: 12,
} as const;

const optionalText = (max: number) =>
  z
    .string()
    .transform((s) => s.trim())
    .refine((s) => s.length <= max, { message: `Too long (max ${max})` })
    .transform((s) => (s.length === 0 ? null : s))
    .nullable()
    .optional();

const requiredText = (min: number, max: number) =>
  z
    .string()
    .transform((s) => s.trim())
    .refine((s) => s.length >= min, { message: `Required (min ${min})` })
    .refine((s) => s.length <= max, { message: `Too long (max ${max})` });

export const CLIMBING_TYPES = [
  'sport',
  'boulder',
  'trad',
  'indoor',
  'multipitch',
  'alpine',
  'ice',
] as const;
export const EXPERIENCE_LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'] as const;
export const VERIFICATION = ['unverified', 'community', 'verified'] as const;

// Version-agnostic UUID (Postgres accepts non-RFC UUIDs like all-1s seed ids).
const uuid = z
  .string()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, {
    message: 'Invalid id',
  });

const gradeField = z
  .string()
  .transform((s) => s.trim())
  .refine((s) => s === '' || isValidGrade(s), { message: 'Invalid grade format' })
  .transform((s) => (s === '' ? null : s))
  .nullable()
  .optional();

// ── Message ─────────────────────────────────────────────────────────────────
export const messageSchema = z.object({
  body: z
    .string()
    .transform((s) => sanitizeText(s))
    .refine((s) => s.length > 0, { message: 'Message cannot be empty' })
    .refine((s) => s.length <= LIMITS.message, { message: 'Message too long' }),
});

/** Strips control characters, collapses runaway whitespace, trims. */
export function sanitizeText(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s{2,}/g, (m) => (m.includes('\n') ? '\n' : ' '))
    .trim();
}

// ── Shared media field (storage paths in DB) ────────────────────────────────
const mediaUrlsField = z.array(z.string().min(1)).max(3).optional().default([]);

// ── Partner request ─────────────────────────────────────────────────────────
export const partnerRequestSchema = z
  .object({
    title: requiredText(2, LIMITS.title),
    location_text: optionalText(LIMITS.location),
    climbing_type: z.enum(CLIMBING_TYPES).nullable().optional(),
    grade_min: gradeField,
    grade_max: gradeField,
    experience_level: z.enum(EXPERIENCE_LEVELS).nullable().optional(),
    date: z
      .string()
      .nullable()
      .optional()
      .refine((d) => isValidScheduleDate(d ?? undefined), {
        message: 'Date must be valid and not in the past',
      }),
    has_gear: z.boolean().nullable().optional(),
    group_size: z
      .number()
      .int()
      .min(1)
      .max(LIMITS.maxGroupSize)
      .nullable()
      .optional(),
    notes: optionalText(LIMITS.longText),
    media_urls: mediaUrlsField,
  })
  .refine((v) => isValidGradeRange(v.grade_min, v.grade_max), {
    message: 'Grade range is invalid or inverted',
    path: ['grade_max'],
  });

// ── Climb / activity ────────────────────────────────────────────────────────
export const climbSchema = z.object({
  title: optionalText(LIMITS.title),
  location_text: optionalText(LIMITS.location),
  climbing_type: z.enum(CLIMBING_TYPES).nullable().optional(),
  grade: gradeField,
  date: z.string().refine((d) => isValidLogDate(d), {
    message: 'Climb date must be valid and not in the future',
  }),
  notes: optionalText(LIMITS.longText),
  partnerIds: z.array(uuid).max(20).default([]),
  media_urls: mediaUrlsField,
});

// ── Review ──────────────────────────────────────────────────────────────────
export const reviewSchema = z.object({
  reviewer_id: uuid,
  reviewee_id: uuid,
  session_id: uuid.nullable(),
  rating: z.number().int().min(1).max(5),
  tags: z.array(z.string().min(1).max(40)).max(LIMITS.maxTags).default([]),
  comment: optionalText(LIMITS.longText),
}).refine((v) => v.reviewer_id !== v.reviewee_id, {
  message: 'You cannot review yourself',
  path: ['reviewee_id'],
});

// ── Atlas: area / rock / route ──────────────────────────────────────────────
export const areaSchema = z.object({
  name: requiredText(2, LIMITS.title),
  country: optionalText(8),
  description: optionalText(LIMITS.longText),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  types: z.array(z.enum(CLIMBING_TYPES)).max(7).default([]),
});

export const rockSchema = z.object({
  area_id: uuid,
  name: requiredText(2, LIMITS.title),
  description: optionalText(LIMITS.longText),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  image_urls: mediaUrlsField,
});

export const routeSchema = z.object({
  area_id: uuid,
  rock_id: uuid,
  name: requiredText(2, LIMITS.title),
  grade: gradeField,
  length_m: z.number().int().min(1).max(2000).nullable().optional(),
  route_type: z.enum(CLIMBING_TYPES).nullable().optional(),
  protection: optionalText(LIMITS.shortText),
  description: optionalText(LIMITS.longText),
  stars: z.number().int().min(0).max(5).nullable().optional(),
  photo_url: z.string().min(1, 'Route photo is required'),
});

// ── Post / training / event / certification ─────────────────────────────────
export const postSchema = z.object({
  content: requiredText(1, LIMITS.longText),
  location_text: optionalText(LIMITS.location),
  grade: gradeField,
  media_urls: mediaUrlsField,
});

export const trainingSchema = z.object({
  title: requiredText(2, LIMITS.title),
  category: z.enum(['strength', 'endurance', 'mobility', 'technique', 'hangboard', 'campus']),
  date: z.string().refine((d) => isValidLogDate(d), { message: 'Invalid training date' }),
  description: optionalText(LIMITS.longText),
  media_urls: mediaUrlsField,
});

export const eventSchema = z.object({
  title: requiredText(2, LIMITS.title),
  kind: z.enum(['trip', 'indoor', 'competition', 'meetup', 'workshop']),
  location_text: optionalText(LIMITS.location),
  date: z.string().refine((d) => isValidIsoDate(d) && isValidScheduleDate(d), {
    message: 'Event date must be valid and not in the past',
  }),
  description: optionalText(LIMITS.longText),
  media_urls: mediaUrlsField,
});

export const credentialSchema = z.object({
  title: requiredText(2, LIMITS.title),
  issuer: optionalText(LIMITS.name),
  kind: z.enum(['course', 'achievement', 'safety_training', 'first_aid', 'external']).default('course'),
  issued_on: z
    .string()
    .nullable()
    .optional()
    .refine((d) => d == null || d === '' || isValidLogDate(d), {
      message: 'Issue date cannot be in the future',
    }),
  media_urls: mediaUrlsField,
});

/** @deprecated */
export const certificationSchema = credentialSchema;

export type PartnerRequestInput = z.infer<typeof partnerRequestSchema>;
export type ClimbInput = z.infer<typeof climbSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type RouteInput = z.infer<typeof routeSchema>;
export type AreaInput = z.infer<typeof areaSchema>;
export type RockInput = z.infer<typeof rockSchema>;
