import { HttpResponse, http } from 'msw'
import { users } from '@/app/mocks/fixtures'
import { env } from '@/shared/config'
import { server } from './setup'

/** Signs the manager in on a plan with these features, for tests of what a plan hides. */
export function onPlan(
  plan: 'trial' | 'basic' | 'pro' | 'yearly',
  features: { assistant: boolean; digest: boolean; staffLimit: number | null },
) {
  server.use(
    http.get(new URL('/api/me', env.VITE_API_URL).href, () =>
      HttpResponse.json({
        data: { ...users.manager, pharmacy: { ...users.manager.pharmacy, plan, features } },
      }),
    ),
  )
}
