import { z } from 'zod'

const envSchema = z.object({
  VITE_API_URL: z.url().default('http://localhost:8000'),
  /** "true" answers API calls from the fake server in src/app/mocks (development only). */
  VITE_API_MOCKS: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
  /** Fake-server groups already built in Laravel, comma separated (e.g. "login,staff"). */
  VITE_LIVE_MODULES: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean),
    ),
})

/** Settings read once from the environment file and checked, so a typo fails at start-up. */
export const env = envSchema.parse(import.meta.env)
