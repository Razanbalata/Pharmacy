import { useQuery } from '@tanstack/react-query'
import { SearchX } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { payerQueries } from '@/entities/dispensing/payer'
import { PayerFormDrawer } from '@/features/payer/manage'
import { PayerSettlementDrawer } from '@/features/payer/settle'
import { paths, to } from '@/shared/config'
import { formatMoney } from '@/shared/lib/money'
import { Button, buttonVariants } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/empty-state'
import { PageSkeleton } from '@/shared/ui/skeleton'

const th = 'px-4 py-3 text-start text-small font-semibold text-ink-muted whitespace-nowrap'
const td = 'px-4 py-3 align-top'

/** One payer's account: the claims from sales it covered, its settlements, and returns. */
export function PayerStatementPage() {
  const { t, i18n } = useTranslation()
  const id = Number(useParams().id)
  const [open, setOpen] = useState<'edit' | 'settle' | null>(null)
  const { data, isPending, isError } = useQuery({
    ...payerQueries.statement(id),
    enabled: Number.isInteger(id),
  })
  const date = new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-PS' : 'en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    numberingSystem: 'latn',
  })

  if (isError || !Number.isInteger(id)) {
    return (
      <EmptyState
        icon={<SearchX className="size-6" />}
        title={t('payers.statement.notFound')}
        actions={
          <Link to={paths.payers} className={buttonVariants({ variant: 'secondary' })}>
            {t('payers.statement.back')}
          </Link>
        }
      />
    )
  }
  if (isPending) return <PageSkeleton variant="detail" />

  const { payer } = data
  const money = (value: number) => (value ? formatMoney(value) : '')
  const cards: [string, number][] = [
    [t('payers.statement.claimed'), data.claimed],
    [t('payers.statement.settled'), data.settled],
    [t('payers.statement.returned'), data.returned],
  ]

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link to={paths.payers} className="text-small text-brand-strong hover:underline">
            ← {t('payers.statement.back')}
          </Link>
          <h1 className="mt-1 font-display text-display">{payer.name}</h1>
          <p className="mt-1 text-body text-ink-muted">
            {t(`payers.kinds.${payer.kind}`)} ·{' '}
            {t('payers.statement.covers', { coverage: payer.coverage })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setOpen('edit')}>
            {t('payers.edit')}
          </Button>
          {payer.balance > 0 && (
            <Button size="sm" onClick={() => setOpen('settle')}>
              {t('payers.settleAction')}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-warning bg-warning-soft p-4">
          <p className="text-small text-warning">{t('payers.statement.owedNow')}</p>
          <p className="tabular mt-1 font-display text-title">{formatMoney(payer.balance)} ₪</p>
        </div>
        {cards.map(([label, value]) => (
          <div
            key={label}
            className="rounded-lg border border-border bg-surface-100 p-4 shadow-card"
          >
            <p className="text-small text-ink-muted">{label}</p>
            <p className="tabular mt-1 font-display text-title">{formatMoney(value)} ₪</p>
          </div>
        ))}
      </div>

      <div className="relative overflow-x-auto rounded-lg border border-border bg-surface-100 shadow-card">
        <table className="w-full border-collapse text-body">
          <caption className="sr-only">{payer.name}</caption>
          <thead>
            <tr className="border-b border-border">
              <th className={th}>{t('payers.statement.columns.date')}</th>
              <th className={th}>{t('payers.statement.columns.what')}</th>
              <th className={`${th} text-end`}>{t('payers.statement.columns.debit')}</th>
              <th className={`${th} text-end`}>{t('payers.statement.columns.credit')}</th>
              <th className={`${th} text-end`}>{t('payers.statement.columns.balance')}</th>
            </tr>
          </thead>
          <tbody>
            {data.lines.map((line) => (
              <tr key={line.id} className="border-b border-border last:border-0">
                <td className={`${td} tabular`}>{date.format(new Date(line.date))}</td>
                <td className={td}>
                  <span className="font-semibold">{t(`payers.statement.kinds.${line.kind}`)}</span>{' '}
                  {line.invoiceId && line.kind === 'claim' ? (
                    <Link
                      to={to(paths.invoiceDetail, { id: line.invoiceId })}
                      className="tabular text-brand-strong hover:underline"
                    >
                      <bdi dir="ltr">{line.reference}</bdi>
                    </Link>
                  ) : (
                    <bdi dir="ltr" className="tabular text-ink-muted">
                      {line.reference}
                    </bdi>
                  )}
                  {(line.member || line.method || line.detail) && (
                    <span className="block text-caption text-ink-muted">
                      {[
                        line.member && t('payers.statement.member', { member: line.member }),
                        line.method && t(`payers.methods.${line.method}`),
                        line.detail,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  )}
                </td>
                <td className={`${td} tabular text-end`}>{money(line.debit)}</td>
                <td className={`${td} tabular text-end text-success`}>{money(line.credit)}</td>
                <td className={`${td} tabular text-end font-semibold`}>
                  {formatMoney(line.balance)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.lines.length === 0 && (
          <p className="p-4 text-center text-small text-ink-muted">{t('payers.statement.empty')}</p>
        )}
      </div>

      {open === 'edit' && <PayerFormDrawer open payer={payer} onClose={() => setOpen(null)} />}
      {open === 'settle' && (
        <PayerSettlementDrawer open payer={payer} onClose={() => setOpen(null)} />
      )}
    </div>
  )
}
