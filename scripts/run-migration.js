import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import postgres from 'postgres';

function readEnvDatabaseUrl() {
  if (globalThis.process?.env?.DATABASE_URL) {
    return globalThis.process.env.DATABASE_URL;
  }
  const envPath = resolve('.env');
  if (!existsSync(envPath)) return '';
  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = trimmed.match(/^DATABASE_URL\s*=\s*(.+)$/);
    if (match) {
      return match[1].trim().replace(/^["']|["']$/g, '');
    }
  }
  return '';
}

function normalizePostgresUrl(rawUrl) {
  if (!rawUrl) return '';
  const protoIdx = rawUrl.indexOf('://');
  if (protoIdx === -1) return rawUrl;
  const authStart = protoIdx + 3;
  const lastAt = rawUrl.lastIndexOf('@');
  if (lastAt === -1) return rawUrl;
  const userColon = rawUrl.indexOf(':', authStart);
  if (userColon === -1 || userColon > lastAt) return rawUrl;

  const prefix = rawUrl.slice(0, userColon + 1);
  const rawPassword = rawUrl.slice(userColon + 1, lastAt);
  const suffix = rawUrl.slice(lastAt);
  const safePassword = /%[0-9A-Fa-f]{2}/.test(rawPassword)
    ? rawPassword
    : encodeURIComponent(rawPassword);
  return `${prefix}${safePassword}${suffix}`;
}

const url = normalizePostgresUrl(readEnvDatabaseUrl());
if (!url || url.includes('[YOUR-PASSWORD]')) {
  console.error('Missing valid DATABASE_URL in .env. Please replace [YOUR-PASSWORD] with your Supabase DB password.');
  globalThis.process.exit(1);
}

const migrationsDir = resolve('supabase/migrations');
const migrationFiles = readdirSync(migrationsDir)
  .filter((f) => f.endsWith('.sql'))
  .sort();

const sql = postgres(url, {
  prepare: false,
  max: 1
});

try {
  for (const file of migrationFiles) {
    const filePath = join(migrationsDir, file);
    const migrationSql = readFileSync(filePath, 'utf8');
    console.log(`Applying ${file}...`);
    await sql.unsafe(migrationSql);
  }
  console.log(`All ${migrationFiles.length} migrations applied successfully!`);
} catch (err) {
  console.error('Migration failed:', err?.message || err);
  globalThis.process.exitCode = 1;
} finally {
  await sql.end();
}
