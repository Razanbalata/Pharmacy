import { Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { paths } from '@/shared/config'

/**
 * Shown in place of something the pharmacy's plan does not include, with the way to a bigger plan.
 */
export function PlanUpgradeNotice({ title, body }: { title: string; body: string }) {
  const { t } = useTranslation()
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-lg border border-border bg-surface-100 p-8 text-center">
      <Sparkles aria-hidden className="size-8 text-brand" />
      <h2 className="text-title font-semibold">{title}</h2>
      <p className="text-body text-fg-muted">{body}</p>
      <Link
        to={`${paths.settings}#plan`}
        className="mt-2 flex h-10 items-center rounded-md bg-brand px-5 text-body font-medium text-white hover:bg-brand-strong"
      >
        {t('plan.seePlans')}
      </Link>
    </section>
  )
}
