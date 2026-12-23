import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { env } from '../config/env.js';
import * as schema from './schema/index.js';
import * as relations from './relations.js';
import { logger } from '../utils/logger.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: env.DB_POOL_MAX,
  idleTimeoutMillis: env.DB_IDLE_TIMEOUT_MS,
  connectionTimeoutMillis: 15000,
  keepAlive: true,
  ssl:
    env.NODE_ENV === 'production' ||
    env.DATABASE_URL.includes('supabase.co') ||
    env.DATABASE_URL.includes('supabase.com')
      ? { rejectUnauthorized: false }
      : undefined,
});

pool.on('error', (err) => {
  logger.error({ err }, 'Unexpected error on idle PostgreSQL client');
});

export const db = drizzle(pool, {
  schema: { ...schema, ...relations },
});

export type DbClient = typeof db;
