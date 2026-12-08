import { useQuery } from '@tanstack/react-query'
import { CalendarClock } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import {
  REFILL_WINDOWS,
  refillQueries,
  type RefillPlan,
  type RefillWindow,
} from '@/entities/dispensing/refill'
import { RefillPlanDrawer } from '@/features/refill/manage-plan'
import { RefillReminderLink } from '@/features/refill/remind'
import { paths, to } from '@/shared/config'
import { formatPhone } from '@/shared/lib/validation'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/empty-state'
import { Segmented } from '@/shared/ui/segmented'
import { DataTable, type Column } from '@/shared/ui/table'

/** Who is due to come back for a chronic medicine soon, so they can be reminded before it runs out. */
export function RefillsPage() {
  const { t, i18n } = useTranslation()
  const [within, setWithin] = useState<RefillWindow>(7)
  const [editing, setEditing] = useState<RefillPlan | null>(null)
  const { data, isPending } = useQuery(refillQueries.due(within))
  const date = new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-PS' : 'en-GB', {
    day: '2-digit',
    month: '2-digit',
    numberingSystem: 'latn',
  })

  const columns: Column<RefillPlan>[] = [
    {
      id: 'customer',
      header: t('refills.columns.customer'),
      cell: (plan) => (
        <span className="flex flex-col">
          <Link
            to={to(paths.customerDetail, { id: plan.customer.id })}
            className="font-semibold hover:text-brand-strong hover:underline"
          >
            {plan.customer.name}
          </Link>
          {plan.customer.phone && (
            <bdi dir="ltr" className="tabular text-caption text-ink-muted">
              {formatPhone(plan.customer.phone)}
            </bdi>
          )}
        </span>
      ),
    },
    {
      id: 'product',
      header: t('refills.columns.product'),
      cell: (plan) => (
        <span className="flex flex-col">
          <span>{plan.product.name}</span>
          <span className="text-caption text-ink-muted">
            {t('refills.every', { days: plan.everyDays })}
          </span>
        </span>
      ),
    },
    {
      id: 'due',
      header: t('refills.columns.due'),
      cell: (plan) => (
        <span className="flex items-center gap-2">
          <bdi className="tabular">{date.format(new Date(plan.nextDue))}</bdi>
          {plan.daysLeft < 0 ? (
            <Badge tone="danger">{t('refills.overdue', { count: -plan.daysLeft })}</Badge>
          ) : plan.daysLeft === 0 ? (
            <Badge tone="warning">{t('refills.today')}</Badge>
          ) : (
            <Badge tone="info">{t('refills.inDays', { count: plan.daysLeft })}</Badge>
          )}
        </span>
      ),
    },
    {
      id: 'last',
      header: t('refills.columns.last'),
      cell: (plan) =>
        plan.lastFilledOn ? (
          <bdi className="tabular">{date.format(new Date(plan.lastFilledOn))}</bdi>
        ) : (
          '—'
        ),
    },
    {
      id: 'actions',
      header: <span className="sr-only">{t('refills.columns.actions')}</span>,
      cell: (plan) => (
        <span className="flex items-center justify-end gap-1">
          {plan.remindedAt && (
            <span className="text-caption text-success">{t('refills.reminded')}</span>
          )}
          <RefillReminderLink plan={plan} />
          <Button
            size="sm"
            variant="ghost"
            aria-label={t('refills.editFor', { name: plan.product.name })}
            onClick={() => setEditing(plan)}
          >
            {t('refills.edit')}
          </Button>
        </span>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-display">{t('refills.title')}</h1>
        <p className="mt-1 max-w-2xl text-body text-ink-muted">{t('refills.subtitle')}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Segmented<`${RefillWindow}`>
          label={t('refills.window')}
          value={`${within}`}
          onChange={(next) => setWithin(Number(next) as RefillWindow)}
          options={REFILL_WINDOWS.map((value) => ({
            value: `${value}`,
            label: t('refills.windowOption', { count: value }),
          }))}
        />
        {data && (
          <p className="text-small text-ink-muted">
            {t('refills.summary', {
              overdue: data.summary.overdue,
              today: data.summary.today,
              soon: data.summary.soon,
            })}
          </p>
        )}
      </div>

      <DataTable
        caption={t('refills.title')}
        columns={columns}
        rows={data?.data ?? []}
        getRowId={(plan) => String(plan.id)}
        loading={isPending}
        empty={
          <EmptyState
            icon={<CalendarClock className="size-6" />}
            title={t('refills.empty')}
            description={t('refills.emptyHint')}
          />
        }
      />

      {editing && (
        <RefillPlanDrawer
          open
          customer={editing.customer}
          plan={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
