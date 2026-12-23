import * as dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(5000),
  HOST: z.string().default('0.0.0.0'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  // Database
  DATABASE_URL: z.string().min(1).default('postgresql://postgres:postgres@localhost:5432/postgres'),
  DB_POOL_MAX: z.coerce.number().default(10),
  DB_IDLE_TIMEOUT_MS: z.coerce.number().default(30000),

  // Supabase
  SUPABASE_URL: z.string().optional().default('https://example.supabase.co'),
  SUPABASE_ANON_KEY: z.string().optional().default('anon-key'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default('service-role-key'),
  SUPABASE_STORAGE_BUCKET: z.string().default('employee-photos'),
  SUPABASE_EMPLOYEE_BUCKET: z.string().default('employee-photos'),
  SUPABASE_VIOLATIONS_BUCKET: z.string().default('violation-snapshots'),

  // Security & CORS
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  JWT_SECRET: z.string().default('super-secret-default-jwt-key-for-development'),

  // AI Integration
  AI_SERVICE_URL: z.string().default('http://localhost:8000'),
  AI_SERVICE_API_KEY: z.string().optional().default('ai-service-token'),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('❌ Invalid environment variables configuration:', parsedEnv.error.format());
}

export const env = parsedEnv.success ? parsedEnv.data : envSchema.parse({});
export type Env = z.infer<typeof envSchema>;
