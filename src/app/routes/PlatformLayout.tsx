import { Menu } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, Outlet, useNavigation } from 'react-router'
import { isPlatformOwner, landingPathFor, useCurrentUser } from '@/entities/session'
import { ChangeOwnPasswordButton, ChangeOwnPasswordDialog } from '@/features/auth/change-password'
import { LogoutButton } from '@/features/auth/logout'
import { ApiError } from '@/shared/api'
import { paths } from '@/shared/config'
import { Drawer } from '@/shared/ui/dialog'
import { PageSkeleton } from '@/shared/ui/skeleton'
import { PlatformNav } from '@/widgets/platform-nav'

/** The platform owner's frame. Pharmacy users are sent back to their own screens. */
export function PlatformLayout() {
  const { t } = useTranslation()
  const { data: user, error, isPending } = useCurrentUser()
  const navigation = useNavigation()
  const [changingPassword, setChangingPassword] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  if (error instanceof ApiError && error.isUnauthenticated)
    return <Navigate to={paths.login} replace />
  if (isPending || !user) return <PageSkeleton variant="list" />
  if (!isPlatformOwner(user)) return <Navigate to={landingPathFor(user)} replace />

  const footer = (
    <>
      <ChangeOwnPasswordButton
        onDark
        onClick={() => {
          setMenuOpen(false)
          setChangingPassword(true)
        }}
      />
      <LogoutButton />
    </>
  )

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 md:block">
        <PlatformNav footer={footer} />
      </aside>

      <Drawer
        side="start"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={t('platform.name')}
        bodyClassName="p-0"
      >
        <PlatformNav footer={footer} onNavigate={() => setMenuOpen(false)} />
      </Drawer>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 bg-platform px-4 text-white md:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={t('nav.openMenu')}
            className="rounded-md p-2 hover:bg-white/10"
          >
            <Menu aria-hidden className="size-5" />
          </button>
          <span className="font-display text-body-strong">{t('app.name')}</span>
          <span className="text-caption text-platform-muted">{t('platform.name')}</span>
        </header>
        <main className="mx-auto w-full max-w-[1800px] flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          {navigation.state === 'loading' ? <PageSkeleton variant="list" /> : <Outlet />}
        </main>
      </div>
      <ChangeOwnPasswordDialog open={changingPassword} onClose={() => setChangingPassword(false)} />
    </div>
  )
}
