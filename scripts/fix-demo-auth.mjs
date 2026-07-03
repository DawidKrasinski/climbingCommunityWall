/**
 * Repair SQL-seeded demo auth rows so GoTrue can sign in (hosted Supabase).
 * Fixes NULL token columns that cause "Database error querying schema".
 *
 * Usage: npm run db:fix-auth
 */

import pg from 'pg';
import { loadEnvLocal } from './load-env.mjs';

loadEnvLocal();

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL required in .env.local');
  process.exit(1);
}

const client = new pg.Client({
  connectionString: databaseUrl,
  ssl: databaseUrl.includes('localhost') ? false : { rejectUnauthorized: false },
});

const FIX_SQL = `
-- Demo users from seed.sql (exclude real accounts)
update auth.users u
set
  confirmation_token = coalesce(confirmation_token, ''),
  recovery_token = coalesce(recovery_token, ''),
  email_change_token_new = coalesce(email_change_token_new, ''),
  email_change = coalesce(email_change, ''),
  encrypted_password = crypt('password123', gen_salt('bf', 10))
where u.email like '%@example.com'
  and u.email not like 'test-%@example.com';

update auth.identities i
set identity_data = i.identity_data
  || jsonb_build_object('email_verified', true, 'phone_verified', false)
from auth.users u
where i.user_id = u.id
  and u.email like '%@example.com'
  and u.email not like 'test-%@example.com';
`;

async function testSignIn(email) {
  const url = process.env.VITE_SUPABASE_URL;
  const anon = process.env.VITE_SUPABASE_ANON_KEY;
  const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: anon,
      Authorization: `Bearer ${anon}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password: 'password123' }),
  });
  return { email, status: res.status, body: await res.text() };
}

await client.connect();
console.log('Applying auth fixes for demo @example.com users...');
await client.query('begin');
try {
  await client.query(FIX_SQL);
  await client.query('commit');
  console.log('✓ SQL fix applied');
} catch (err) {
  await client.query('rollback');
  console.error('SQL fix failed:', err.message);
  process.exit(1);
} finally {
  await client.end();
}

const marek = await testSignIn('marek@example.com');
console.log('Sign-in test:', marek.status, marek.body.slice(0, 120));
if (marek.status === 200) {
  console.log('Done. Log in with marek@example.com / password123');
} else {
  console.error('Sign-in still failing — paste output above for debugging.');
  process.exit(1);
}
