import 'dotenv/config';
import { z } from 'zod';

/**
 * Every environment variable the API uses is declared and validated here.
 * If config is missing or malformed the process refuses to boot — a loud
 * crash at startup instead of a silent failure at 2am during a live call.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:3000')
    .transform((v) => v.split(',').map((origin) => origin.trim())),
  // Local default keeps `npm run dev` zero-config; production points at Atlas.
  MONGODB_URI: z.string().url().default('mongodb://127.0.0.1:27017/ai-receptionist'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Logger isn't available yet at this point in boot — console is correct here.
  console.error('❌ Invalid environment configuration:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
