import { Lock, TimerReset } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { CurrentUser } from '@/entities/session'
import { paths } from '@/shared/config'
import { daysUntil } from '@/shared/lib/date'
import { cn } from '@/shared/lib/cn'

/**
 * Says plainly where the subscription stands once it has ended: still working for the grace days,
 * then read-only until paid. Shows nothing while the plan runs.
 */
export function PlanStatusBanner({ user }: { user: CurrentUser }) {
  const { t } = useTranslation()
  const { pharmacy } = user
  const isManager = user.role === 'manager'
  const daysLeft = daysUntil(pharmacy.planEndsAt)
  const graceLeft = daysLeft + (pharmacy.graceDays ?? 3)

  let tone: 'warning' | 'danger'
  let title: string
  let detail: string
  if (pharmacy.status === 'suspended') {
    tone = 'danger'
    title = t('planStatus.suspendedTitle')
    detail = t('planStatus.suspendedDetail')
  } else if (pharmacy.status === 'lapsed') {
    tone = 'danger'
    title = t('planStatus.lapsedTitle')
    detail = isManager ? t('planStatus.lapsedManager') : t('planStatus.lapsedStaff')
  } else if (daysLeft < 0 && graceLeft >= 0) {
    tone = 'warning'
    title =
      graceLeft === 0
        ? t('planStatus.graceToday')
        : t('planStatus.graceTitle', { count: graceLeft })
    detail = isManager ? t('planStatus.graceManager') : t('planStatus.graceStaff')
  } else {
    return null
  }

  const Icon = tone === 'danger' ? Lock : TimerReset
  return (
    <output
      className={cn(
        'flex flex-wrap items-center gap-3 border-b px-4 py-2.5 text-small sm:px-6 lg:px-8',
        tone === 'danger'
          ? 'border-danger/30 bg-danger-soft text-danger'
          : 'border-warning/30 bg-warning-soft text-warning',
      )}
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="font-semibold">{title}</span> <span className="text-ink">{detail}</span>
      </span>
      {isManager && pharmacy.status !== 'suspended' && (
        <Link
          to={`${paths.settings}#plan`}
          className="rounded-md bg-surface-100 px-3 py-1.5 font-semibold text-ink shadow-card hover:bg-surface-200"
        >
          {t('planStatus.pay')}
        </Link>
      )}
    </output>
  )
}
