import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_ORIGIN: z.string().url().default('http://localhost:5173'),
  API_ORIGIN: z.string().url().default('http://localhost:4000'),
  DATABASE_URL: z.string().optional(),
  AUTH0_DOMAIN: z.string().optional(),
  AUTH0_AUDIENCE: z.string().optional(),
  AUTH0_CLIENT_ID: z.string().optional(),
  AUTH0_CLIENT_SECRET: z.string().optional(),
  AUTH0_MANAGEMENT_CLIENT_ID: z.string().optional(),
  AUTH0_MANAGEMENT_CLIENT_SECRET: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  AGORA_APP_ID: z.string().optional(),
  AGORA_APP_CERTIFICATE: z.string().optional(),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  FACEBOOK_GROUP_URL: z.string().url().default('https://www.facebook.com/'),
  DISCORD_INVITE_URL: z.string().url().default('https://discord.com/')
});

export const env = envSchema.parse(process.env);
export const isProduction = env.NODE_ENV === 'production';

export function assertProductionEnv() {
  if (!isProduction) return;
  const missing = [
    ['DATABASE_URL', env.DATABASE_URL],
    ['AUTH0_DOMAIN', env.AUTH0_DOMAIN],
    ['AUTH0_AUDIENCE', env.AUTH0_AUDIENCE],
    ['AUTH0_CLIENT_ID', env.AUTH0_CLIENT_ID],
    ['AUTH0_CLIENT_SECRET', env.AUTH0_CLIENT_SECRET],
    ['AUTH0_MANAGEMENT_CLIENT_ID', env.AUTH0_MANAGEMENT_CLIENT_ID],
    ['AUTH0_MANAGEMENT_CLIENT_SECRET', env.AUTH0_MANAGEMENT_CLIENT_SECRET],
    ['STRIPE_SECRET_KEY', env.STRIPE_SECRET_KEY],
    ['STRIPE_WEBHOOK_SECRET', env.STRIPE_WEBHOOK_SECRET],
    ['AGORA_APP_ID', env.AGORA_APP_ID],
    ['AGORA_APP_CERTIFICATE', env.AGORA_APP_CERTIFICATE],
    ['CLOUDINARY_CLOUD_NAME', env.CLOUDINARY_CLOUD_NAME],
    ['CLOUDINARY_API_KEY', env.CLOUDINARY_API_KEY],
    ['CLOUDINARY_API_SECRET', env.CLOUDINARY_API_SECRET],
    ['FACEBOOK_GROUP_URL', env.FACEBOOK_GROUP_URL],
    ['DISCORD_INVITE_URL', env.DISCORD_INVITE_URL]
  ]
    .filter(([, value]) => !value)
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(`Missing production environment variables: ${missing.join(', ')}`);
  }
}
