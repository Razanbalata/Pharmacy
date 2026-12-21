import { RotateCw, TriangleAlert, WifiOff } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { isRouteErrorResponse, Link, useLocation, useRouteError } from 'react-router'
import { reportClientError } from '@/shared/api'

/** A screen that could not load because the internet is off, not because of a bug. */
function isOffline(error: unknown): boolean {
  const text = error instanceof Error ? error.message : ''
  return (
    !navigator.onLine || /dynamically imported module|Importing a module script failed/i.test(text)
  )
}

/**
 * Shown in place of a screen that broke, in Arabic, with a way out. The platform owner gets the
 * error on Telegram (once), unless it was only the internet.
 */
export function RouteError() {
  const { t } = useTranslation()
  const error = useRouteError()
  const { pathname } = useLocation()
  const offline = isOffline(error)
  const notFound = isRouteErrorResponse(error) && error.status === 404

  useEffect(() => {
    if (!offline && !notFound) reportClientError(error, pathname)
  }, [error, pathname, offline, notFound])

  const Icon = offline ? WifiOff : TriangleAlert
  return (
    <main className="flex min-h-[60vh] items-center justify-center p-6">
      <section
        role="alert"
        className="flex max-w-md flex-col items-center gap-3 rounded-lg border border-border bg-surface-100 p-8 text-center"
      >
        <Icon aria-hidden className="size-9 text-warning" />
        <h1 className="text-title font-semibold">
          {offline ? t('errorScreen.offlineTitle') : t('errorScreen.title')}
        </h1>
        <p className="text-body text-fg-muted">
          {offline ? t('errorScreen.offlineBody') : t('errorScreen.body')}
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="flex h-10 items-center gap-2 rounded-md bg-brand px-5 text-body font-medium text-white hover:bg-brand-strong"
          >
            <RotateCw aria-hidden className="size-4" />
            {t('errorScreen.reload')}
          </button>
          <Link
            to="/"
            className="flex h-10 items-center rounded-md border border-border-strong px-5 text-body hover:bg-surface-200"
          >
            {t('errorScreen.home')}
          </Link>
        </div>
      </section>
    </main>
  )
}
