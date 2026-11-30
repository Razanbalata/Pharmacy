import { setupWorker } from 'msw/browser'
import { env } from '@/shared/config'
import { setMockRole, type MockRole } from './fixtures'
import { fakeHandlers, handlerGroups } from './handlers'

/** Laravel role -> fake-server role, so the fake modules answer as the real user. */
const ROLE_FOR_FAKES: Record<string, MockRole> = {
  manager: 'manager',
  pharmacist: 'pharmacist',
  cashier: 'cashier',
  platform_owner: 'platform',
}

export async function startMockServer(): Promise<void> {
  const live = env.VITE_LIVE_MODULES
  const unknown = live.filter((name) => !(name in handlerGroups))
  if (unknown.length > 0) {
    console.warn(`[mocks] VITE_LIVE_MODULES: unknown group(s) ${unknown.join(', ')}`)
  }
  if (live.length > 0) console.warn(`[mocks] live on Laravel: ${live.join(', ')}`)

  const worker = setupWorker(...fakeHandlers(live))

  // When login is live, the fake modules still need to know who signed in.
  worker.events.on('response:bypass', ({ request, response }) => {
    const path = new URL(request.url).pathname
    if (path === '/api/logout' && response.ok) setMockRole(null)
    if (path !== '/api/me' && path !== '/api/login') return
    if (!response.ok) return
    void response
      .clone()
      .json()
      .then((body: { data?: { role?: string } }) => {
        const role = body.data?.role && ROLE_FOR_FAKES[body.data.role]
        if (role) setMockRole(role)
      })
      .catch(() => undefined)
  })

  await worker.start({ onUnhandledFrame: 'bypass', quiet: true })
}
