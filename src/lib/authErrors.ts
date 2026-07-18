/**
 * Auth form validation and error formatting for login/signup screens.
 */

import { z } from 'zod';

/** Human-readable message from Supabase Auth, Zod, or generic errors. */
export function formatAuthError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (typeof err === 'string' && err.trim()) return err;

  if (err && typeof err === 'object') {
    const o = err as Record<string, unknown>;
    if (typeof o.message === 'string' && o.message.trim()) return o.message;
    if (typeof o.error_description === 'string' && o.error_description.trim()) return o.error_description;
    if (typeof o.code === 'string' && o.code.trim()) return o.code;
  }

  return fallback;
}

/** Shared Zod schema for email/password auth forms (name optional for login). */
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters').optional(),
});
