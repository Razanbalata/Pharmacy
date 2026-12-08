import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { resetDb } from '@/app/mocks/db'
import { handlers } from '@/app/mocks/handlers'
import { useCart } from '@/entities/cart'
import { i18n } from '@/shared/i18n'
import { useToastStore } from '@/shared/ui/toast'

// The fake data is dated up to the afternoon of the design's day, so the tests live that evening.
// Only the date is faked; it still moves forward, and timers stay real.
vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true })
vi.setSystemTime(new Date('2026-11-24T18:00:00+02:00'))

// A page may take more than the 1 s default to load on a slower machine; wait up to 5 s.
configure({ asyncUtilTimeout: 5000 })

// The page has no real layout to scroll; each new page asks to open at its top.
window.scrollTo = () => {}

/** The same fake server the browser uses, so tests and development see the same data. */
export const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

// Tests read Arabic labels, the app's default language.
beforeEach(async () => {
  localStorage.clear()
  useToastStore.setState({ toasts: [] })
  useCart.getState().clear('فاتورة 1')
  resetDb()
  await i18n.changeLanguage('ar')
})

afterEach(() => {
  cleanup()
  server.resetHandlers()
})

afterAll(() => server.close())

// jsdom has <dialog> but not its modal methods yet; this is just enough for tests.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false
  }
}
