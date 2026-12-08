import { Outlet, ScrollRestoration } from 'react-router'
import { Toaster } from '@/shared/ui/toast'
import { OfflineBanner } from '@/widgets/network-status'

/** Wraps every page, signed in or not: offline banner, quick messages, and a new page opening at its top. */
export function RootLayout() {
  return (
    <>
      <OfflineBanner />
      <Outlet />
      <Toaster />
      <ScrollRestoration />
    </>
  )
}
