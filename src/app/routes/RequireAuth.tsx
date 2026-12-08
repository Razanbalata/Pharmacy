import { Navigate, Outlet, useLocation } from 'react-router'
import { isPlatformOwner, useCurrentUser } from '@/entities/session'
import { ApiError } from '@/shared/api'
import { paths } from '@/shared/config'
import { PageSkeleton } from '@/shared/ui/skeleton'
import { OfflineSync } from '@/widgets/network-status'

/** Signed-in pages that have no sidebar yet, like setting up the pharmacy. */
export function RequireAuth() {
  const { data: user, error, isPending } = useCurrentUser()
  const location = useLocation()
  if (error instanceof ApiError && error.isUnauthenticated)
    return <Navigate to={paths.login} replace />
  if (isPending || !user) {
    return (
      <div className="p-8">
        <PageSkeleton variant="form" />
      </div>
    )
  }
  // A temporary password opens nothing else until the person picks their own.
  if (
    !isPlatformOwner(user) &&
    user.mustChangePassword &&
    location.pathname !== paths.changePassword
  )
    return <Navigate to={paths.changePassword} replace />
  return (
    <>
      <OfflineSync />
      <Outlet />
    </>
  )
}
