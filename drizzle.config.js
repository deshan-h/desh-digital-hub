import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'drizzle-kit';

function readEnvDatabaseUrl() {
  if (globalThis.process?.env?.DATABASE_URL) {
    return globalThis.process.env.DATABASE_URL;
  }
  try {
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
  } catch {
    return '';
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
  const normalizedSuffix = suffix.replace(
    /^(@[^/]*\.pooler\.supabase\.com):6543(\/|$)/,
    '$1:5432$2'
  );
  return `${prefix}${safePassword}${normalizedSuffix}`;
}

export default defineConfig({
  schema: './src/db/schema.js',
  out: './supabase/migrations',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  tablesFilter: [
    'customers',
    'daily_sales',
    'customer_dues',
    'expenses',
    'pending_orders',
    'pos_categories',
    'repairs',
    'settings',
    'inquiries'
  ],
  dbCredentials: {
    url: normalizePostgresUrl(readEnvDatabaseUrl())
  }
});
