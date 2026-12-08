import { useQuery } from '@tanstack/react-query'
import { ShieldPlus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { payerQueries, type Payer } from '@/entities/dispensing/payer'
import { PayerFormDrawer } from '@/features/payer/manage'
import { PayerSettlementDrawer } from '@/features/payer/settle'
import { paths, to } from '@/shared/config'
import { formatMoney } from '@/shared/lib/money'
import { formatPhone } from '@/shared/lib/validation'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/empty-state'
import { DataTable, type Column } from '@/shared/ui/table'

type Open = { kind: 'add' } | { kind: 'edit' | 'settle'; payer: Payer } | null

/** Insurers and other payers: the share each covers, and what each owes from the sales it covered. */
export function PayersPage() {
  const { t } = useTranslation()
  const [open, setOpen] = useState<Open>(null)
  const { data, isPending } = useQuery(payerQueries.list())

  const columns: Column<Payer>[] = [
    {
      id: 'payer',
      header: t('payers.columns.payer'),
      cell: (payer) => (
        <span className="flex flex-col">
          <Link
            to={to(paths.payerDetail, { id: payer.id })}
            className="font-semibold hover:text-brand-strong hover:underline"
          >
            {payer.name}
          </Link>
          <span className="text-caption text-ink-muted">
            {t(`payers.kinds.${payer.kind}`)}
            {payer.phone ? ' · ' : ''}
            {payer.phone && (
              <bdi dir="ltr" className="tabular">
                {formatPhone(payer.phone)}
              </bdi>
            )}
          </span>
        </span>
      ),
    },
    {
      id: 'coverage',
      header: t('payers.columns.coverage'),
      numeric: true,
      cell: (payer) => `${payer.coverage}%`,
    },
    {
      id: 'claims',
      header: t('payers.columns.claims'),
      numeric: true,
      cell: (payer) => payer.claims,
    },
    {
      id: 'balance',
      header: t('payers.columns.balance'),
      numeric: true,
      cell: (payer) =>
        payer.balance > 0 ? (
          <span className="font-semibold text-warning">{formatMoney(payer.balance)} ₪</span>
        ) : (
          <span className="text-success">{t('payers.nothingOwed')}</span>
        ),
    },
    {
      id: 'status',
      header: t('payers.columns.status'),
      cell: (payer) =>
        payer.active ? (
          <Badge tone="success">{t('payers.active')}</Badge>
        ) : (
          <Badge tone="neutral">{t('payers.stopped')}</Badge>
        ),
    },
    {
      id: 'actions',
      header: <span className="sr-only">{t('payers.columns.actions')}</span>,
      cell: (payer) => (
        <span className="flex justify-end gap-1">
          {payer.balance > 0 && (
            <Button
              size="sm"
              variant="secondary"
              aria-label={`${t('payers.settleAction')}: ${payer.name}`}
              onClick={() => setOpen({ kind: 'settle', payer })}
            >
              {t('payers.settleAction')}
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            aria-label={`${t('payers.edit')}: ${payer.name}`}
            onClick={() => setOpen({ kind: 'edit', payer })}
          >
            {t('payers.edit')}
          </Button>
        </span>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-display">{t('payers.title')}</h1>
          <p className="mt-1 max-w-2xl text-body text-ink-muted">{t('payers.subtitle')}</p>
        </div>
        <Button onClick={() => setOpen({ kind: 'add' })}>+ {t('payers.add')}</Button>
      </div>

      {data && data.data.length > 0 && (
        <div className="max-w-xs rounded-lg border border-border bg-surface-100 p-4 shadow-card">
          <p className="text-small text-ink-muted">{t('payers.totalOwed')}</p>
          <p className="tabular mt-1 font-display text-title">
            {formatMoney(data.summary.totalOwed)} ₪
          </p>
        </div>
      )}

      <DataTable
        caption={t('payers.title')}
        columns={columns}
        rows={data?.data ?? []}
        getRowId={(payer) => String(payer.id)}
        loading={isPending}
        empty={
          <EmptyState
            icon={<ShieldPlus className="size-6" />}
            tone="brand"
            title={t('payers.empty')}
            description={t('payers.emptyHint')}
          />
        }
      />

      {open?.kind === 'add' && <PayerFormDrawer open onClose={() => setOpen(null)} />}
      {open?.kind === 'edit' && (
        <PayerFormDrawer open payer={open.payer} onClose={() => setOpen(null)} />
      )}
      {open?.kind === 'settle' && (
        <PayerSettlementDrawer open payer={open.payer} onClose={() => setOpen(null)} />
      )}
    </div>
  )
}
