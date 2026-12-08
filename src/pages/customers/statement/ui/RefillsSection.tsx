import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { refillQueries, type RefillPlan } from '@/entities/dispensing/refill'
import { RefillPlanDrawer } from '@/features/refill/manage-plan'
import { RefillReminderLink } from '@/features/refill/remind'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'

/** The customer's chronic medicines, each with when it is next due. */
export function RefillsSection({ customer }: { customer: { id: number; name: string } }) {
  const { t, i18n } = useTranslation()
  const { data: plans = [] } = useQuery(refillQueries.customer(customer.id))
  const [open, setOpen] = useState<{ plan: RefillPlan | null } | null>(null)
  const date = new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-PS' : 'en-GB', {
    day: '2-digit',
    month: '2-digit',
    numberingSystem: 'latn',
  })

  return (
    <section
      aria-labelledby="customer-refills"
      className="rounded-lg border border-border bg-surface-100 p-4 shadow-card"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="customer-refills" className="font-display text-body-strong">
          {t('refills.section')}
        </h2>
        <Button size="sm" variant="secondary" onClick={() => setOpen({ plan: null })}>
          + {t('refills.addPlan')}
        </Button>
      </div>
      {plans.length === 0 ? (
        <p className="mt-2 text-small text-ink-muted">{t('refills.noPlans')}</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {plans.map((plan) => (
            <li key={plan.id} className={cn('flex flex-col gap-1', !plan.active && 'opacity-60')}>
              <span className="flex items-center justify-between gap-2">
                <span className="font-semibold">{plan.product.name}</span>
                <button
                  type="button"
                  onClick={() => setOpen({ plan })}
                  aria-label={t('refills.editFor', { name: plan.product.name })}
                  className="text-small text-brand-strong hover:underline"
                >
                  {t('refills.edit')}
                </button>
              </span>
              <span className="text-caption text-ink-muted">
                {plan.active
                  ? t('refills.planLine', {
                      days: plan.everyDays,
                      date: date.format(new Date(plan.nextDue)),
                    })
                  : t('refills.stopped')}
              </span>
              {plan.active && plan.daysLeft <= 7 && <RefillReminderLink plan={plan} />}
            </li>
          ))}
        </ul>
      )}
      {open && (
        <RefillPlanDrawer open customer={customer} plan={open.plan} onClose={() => setOpen(null)} />
      )}
    </section>
  )
}
