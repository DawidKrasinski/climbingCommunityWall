/**
 * Apply supabase/migrations/*.sql (+ optional seed.sql) via direct Postgres connection.
 *
 * Requires DATABASE_URL in .env.local (Supabase Dashboard → Settings → Database).
 * Uses session/direct connection — not the anon/service Supabase JS client.
 *
 * Usage:
 *   npm run db:migrate          # pending migrations only
 *   npm run db:migrate -- --seed # migrations + seed.sql (once)
 *   npm run db:migrate -- --dry-run
 */

import pg from 'pg';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadEnvLocal, projectRoot } from './load-env.mjs';

const { Client } = pg;

const migrationsDir = join(projectRoot, 'supabase', 'migrations');
const seedPath = join(projectRoot, 'supabase', 'seed.sql');
const SEED_ID = 'seed.sql';

/** Hosted GoTrue requires '' not NULL on token columns for SQL-seeded users. */
const FIX_DEMO_AUTH_SQL = `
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

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const withSeed = args.includes('--seed');
const statusOnly = args.includes('--status');

loadEnvLocal();

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error(
    'DATABASE_URL is required.\n' +
      'Add to .env.local (Supabase Dashboard → Project Settings → Database → Connection string → URI).\n' +
      'Use the direct/session connection (port 5432), not Transaction pooler, for DDL.',
  );
  process.exit(1);
}

function listMigrationFiles() {
  return readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
}

function sslForUrl(url) {
  if (url.includes('localhost') || url.includes('127.0.0.1')) return false;
  return { rejectUnauthorized: false };
}

async function ensureTrackingTable(client) {
  await client.query(`
    create table if not exists public.app_schema_migrations (
      id text primary key,
      applied_at timestamptz not null default now()
    );
  `);
}

async function getAppliedIds(client) {
  const { rows } = await client.query(
    'select id from public.app_schema_migrations order by id',
  );
  return new Set(rows.map((r) => r.id));
}

async function runFile(client, id, filePath) {
  const sql = readFileSync(filePath, 'utf8');
  if (dryRun) {
    console.log(`  [dry-run] would apply: ${id}`);
    return;
  }
  console.log(`  applying ${id}...`);
  await client.query('begin');
  try {
    await client.query(sql);
    await client.query(
      'insert into public.app_schema_migrations (id) values ($1) on conflict (id) do nothing',
      [id],
    );
    await client.query('commit');
    console.log(`  ✓ ${id}`);
  } catch (err) {
    await client.query('rollback');
    throw err;
  }
}

async function main() {
  const migrationFiles = listMigrationFiles();
  if (migrationFiles.length === 0) {
    console.error('No migration files in supabase/migrations/');
    process.exit(1);
  }

  const client = new Client({
    connectionString: databaseUrl,
    ssl: sslForUrl(databaseUrl),
  });

  console.log('Connecting to database...');
  await client.connect();

  try {
    await ensureTrackingTable(client);
    const applied = await getAppliedIds(client);

    if (statusOnly) {
      const unique = [...new Set([...listMigrationFiles(), SEED_ID])];
      console.log('Migration status (app_schema_migrations):');
      for (const id of unique) {
        console.log(`  ${applied.has(id) ? '✓' : '○'} ${id}`);
      }
      console.log(
        '\nNote: Supabase Dashboard → Database → Migrations only lists CLI pushes (supabase db push).',
      );
      console.log('Use Table Editor (public.*) or this command to verify our script.');
      return;
    }

    const pending = migrationFiles.filter((f) => !applied.has(f));
    if (pending.length === 0) {
      console.log('All migrations already applied.');
    } else {
      console.log(`Pending migrations: ${pending.length}`);
      for (const file of pending) {
        await runFile(client, file, join(migrationsDir, file));
      }
    }

    if (withSeed) {
      if (applied.has(SEED_ID) && !dryRun) {
        console.log('Seed already applied (skipped).');
      } else {
        console.log('Running seed...');
        await runFile(client, SEED_ID, seedPath);
      }
      if (!dryRun) {
        console.log('Repairing demo auth users (hosted GoTrue)...');
        await client.query(FIX_DEMO_AUTH_SQL);
        console.log('  ✓ demo auth repaired');
      }
    }

    if (!dryRun) {
      console.log('Done.');
    }
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('Migration failed:', err.message);
  if (err.position) console.error(`  at SQL position ${err.position}`);
  process.exit(1);
});
