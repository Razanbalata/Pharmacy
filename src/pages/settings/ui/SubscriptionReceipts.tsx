import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import type { OwnSubscriptionPayment } from '@/entities/pharmacy'
import { formatMoney } from '@/shared/lib/money'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'

/**
 * The confirmed payments, each with a receipt the pharmacy can print for its own books:
 * number, date, plan, amount, method, and the day the plan now runs to.
 */
export function SubscriptionReceipts({
  payments,
  pharmacyName,
}: {
  payments: OwnSubscriptionPayment[]
  pharmacyName: string
}) {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState<OwnSubscriptionPayment | null>(null)
  const confirmed = payments.filter((payment) => payment.status === 'confirmed')
  if (confirmed.length === 0) return null

  const date = (value: string) =>
    new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-PS' : 'en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      numberingSystem: 'latn',
    }).format(new Date(value))
  const planName = (key: OwnSubscriptionPayment['plan']) => t(`settings.plans.${key}.name`)

  return (
    <section aria-labelledby="subscription-payments" className="mt-5 flex flex-col gap-2">
      <h3 id="subscription-payments" className="text-small font-semibold">
        {t('subscription.history')}
      </h3>
      <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
        {confirmed.map((payment) => (
          <li key={payment.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-small">
            <bdi dir="ltr" className="tabular text-ink-muted">
              {payment.number}
            </bdi>
            <span className="min-w-0 flex-1">
              {planName(payment.plan)} · {formatMoney(payment.amount ?? 0)} ₪
              {payment.paidUntil &&
                ` · ${t('subscription.until', { date: date(payment.paidUntil) })}`}
            </span>
            <Button size="sm" variant="ghost" onClick={() => setOpen(payment)}>
              {t('subscription.receiptOpen')}
            </Button>
          </li>
        ))}
      </ul>

      {open &&
        createPortal(
          <Dialog
            open
            onClose={() => setOpen(null)}
            title={t('subscription.receiptTitle', { number: open.number })}
            footer={
              <>
                <Button onClick={() => window.print()}>{t('subscription.print')}</Button>
                <Button variant="ghost" onClick={() => setOpen(null)}>
                  {t('common.close')}
                </Button>
              </>
            }
          >
            <div className="print-area flex flex-col gap-3 rounded-md border border-border p-4 text-small">
              <p className="font-display text-body-strong">{t('subscription.receiptHeading')}</p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                <dt className="text-ink-muted">{t('subscription.receiptNumber')}</dt>
                <dd>
                  <bdi dir="ltr" className="tabular">
                    {open.number}
                  </bdi>
                </dd>
                <dt className="text-ink-muted">{t('subscription.receiptTo')}</dt>
                <dd>{pharmacyName}</dd>
                <dt className="text-ink-muted">{t('subscription.receiptDate')}</dt>
                <dd className="tabular">{date(open.confirmedAt ?? open.date)}</dd>
                <dt className="text-ink-muted">{t('subscription.receiptPlan')}</dt>
                <dd>{planName(open.plan)}</dd>
                <dt className="text-ink-muted">{t('subscription.receiptAmount')}</dt>
                <dd className="tabular font-semibold">{formatMoney(open.amount ?? 0)} ₪</dd>
                <dt className="text-ink-muted">{t('subscription.receiptMethod')}</dt>
                <dd>{open.method}</dd>
                {open.paidUntil && (
                  <>
                    <dt className="text-ink-muted">{t('subscription.receiptUntil')}</dt>
                    <dd className="tabular">{date(open.paidUntil)}</dd>
                  </>
                )}
              </dl>
              <p className="border-t border-border pt-2 text-caption text-ink-muted">
                {t('subscription.receiptFooter')}
              </p>
            </div>
          </Dialog>,
          document.body,
        )}
    </section>
  )
}
