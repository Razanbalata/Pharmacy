import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { paths } from '@/shared/config'
import { cn } from '@/shared/lib/cn'
import { NAV_ICONS } from '@/shared/ui/icon'

const ITEMS = [
  'platformRequests',
  'platformPharmacies',
  'platformBilling',
  'platformBackups',
] as const

/** The platform owner's menu. Purple, so it is never mixed up with a pharmacy's screens. */
export function PlatformNav({
  footer,
  onNavigate,
}: {
  footer?: ReactNode
  /** Closes the phone menu after a tap. */
  onNavigate?: () => void
}) {
  const { t } = useTranslation()
  return (
    <nav
      aria-label={t('platform.name')}
      className="flex h-full flex-col gap-1.5 bg-platform px-3.5 py-5 text-white"
    >
      <div className="flex items-center gap-2.5 px-2 pb-4">
        <span className="flex size-9 items-center justify-center rounded-md bg-brand font-display font-bold text-on-brand">
          ف
        </span>
        <span className="flex flex-col">
          <span className="font-display text-body-strong">{t('app.name')}</span>
          <span className="text-caption text-platform-muted">{t('platform.name')}</span>
        </span>
      </div>
      {ITEMS.map((key) => (
        <NavLink
          key={key}
          to={paths[key]}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-body font-medium transition-colors',
              isActive
                ? 'bg-platform-accent font-semibold shadow-card'
                : 'text-white/85 hover:bg-white/10 hover:text-white',
            )
          }
        >
          {(() => {
            const Icon = NAV_ICONS[key]
            return Icon ? <Icon aria-hidden className="size-[18px] shrink-0" /> : null
          })()}
          {t(`nav.${key}`)}
        </NavLink>
      ))}
      <div className="mt-auto flex flex-col gap-3 px-2">
        {footer}
        <p className="text-caption text-platform-muted/80">{t('platform.note')}</p>
      </div>
    </nav>
  )
}
