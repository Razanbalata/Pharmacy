import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router'
import { isPlatformOwner, landingPathFor, useCurrentUser } from '@/entities/session'
import { ChangePasswordForm } from '@/features/auth/change-password'
import { AuthShell } from '@/widgets/auth-shell'

/** The first stop of a staff member who signed in with the temporary password the manager sent. */
export function ChangePasswordPage() {
  const { t } = useTranslation()
  const { data: user } = useCurrentUser()
  if (!user) return null
  if (isPlatformOwner(user) || !user.mustChangePassword)
    return <Navigate to={landingPathFor(user)} replace />
  return (
    <AuthShell>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-heading">{t('auth.change.title')}</h1>
        <p className="text-body text-ink-muted">{t('auth.change.intro')}</p>
      </div>
      <ChangePasswordForm user={user} />
    </AuthShell>
  )
}
