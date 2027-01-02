import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  APP_URL: z.string().url(),
  CORS_ORIGIN: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32, 'must be at least 32 characters'),
  // Optional in development. Example for local Mailpit: smtp://localhost:1025
  SMTP_URL: z.string().optional(),
  MAIL_FROM: z.string().default('Fursat <no-reply@localhost>'),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

// Reads and checks environment variables once. Fails fast with the names of bad variables only (never their values).
export function getEnv(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${problems}`);
  }
  cached = parsed.data;
  return cached;
}
