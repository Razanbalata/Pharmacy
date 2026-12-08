import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatMoney } from '@/shared/lib/money'
import { outbox, useOnlineStatus, useOutboxEntries } from '@/shared/lib/offline'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'

/** What the checkout keeps for a sale made offline: enough to list it here. */
interface KeptSale {
  label?: string
  total?: number
}

/** Shows only when there is no connection or work is still waiting to sync. */
export function OfflineBanner() {
  const { t, i18n } = useTranslation()
  const online = useOnlineStatus()
  const entries = useOutboxEntries(outbox)
  const [reviewing, setReviewing] = useState(false)
  const failed = entries.filter((entry) => entry.failedReason)
  const pending = entries.length - failed.length

  if (online && entries.length === 0) return null

  const time = new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-PS' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    numberingSystem: 'latn',
  })

  return (
    <>
      {/* <output> is a live status region, so screen readers announce the change. */}
      <output className="flex flex-wrap items-center gap-3 bg-navy px-4 py-2 text-small text-on-navy">
        <span aria-hidden className="size-2.5 rounded-pill bg-warning" />
        <span className="flex-1">{online ? null : t('network.offline')}</span>
        {pending > 0 && <span className="tabular">{t('network.pending', { count: pending })}</span>}
        {failed.length > 0 && (
          <Button size="sm" variant="secondary" onClick={() => setReviewing(true)}>
            {t('network.failed', { count: failed.length })}
          </Button>
        )}
      </output>
      <Dialog
        open={reviewing && failed.length > 0}
        onClose={() => setReviewing(false)}
        title={t('network.reviewTitle')}
        description={t('network.reviewHint')}
      >
        <ul className="flex flex-col gap-3">
          {failed.map((entry) => {
            const sale = entry.payload as KeptSale
            return (
              <li
                key={entry.id}
                className="flex items-center justify-between gap-3 rounded-md border border-border p-3"
              >
                <div className="text-small">
                  <p className="font-semibold">
                    {sale.label ?? '—'} ·{' '}
                    <bdi className="tabular">{formatMoney(sale.total ?? 0)} ₪</bdi>
                  </p>
                  <p className="text-ink-muted">
                    <bdi>{time.format(new Date(entry.createdAt))}</bdi> ·{' '}
                    {t(
                      entry.failedReason?.endsWith(':stock')
                        ? 'network.reasons.stock'
                        : 'network.reasons.other',
                    )}
                  </p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => void outbox.retry(entry.id)}>
                  {t('network.retry')}
                </Button>
              </li>
            )
          })}
        </ul>
      </Dialog>
    </>
  )
}
