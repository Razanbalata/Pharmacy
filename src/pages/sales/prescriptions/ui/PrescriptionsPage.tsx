import { useQuery } from '@tanstack/react-query'
import { ScrollText } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import {
  PRESCRIPTION_PERIODS,
  PrescriptionImageButton,
  prescriptionQueries,
  type PrescriptionPeriod,
} from '@/entities/dispensing/prescription'
import { paths, to } from '@/shared/config'
import { formatPhone } from '@/shared/lib/validation'
import { EmptyState } from '@/shared/ui/empty-state'
import { Input } from '@/shared/ui/field'
import { Segmented } from '@/shared/ui/segmented'
import { SkeletonRows } from '@/shared/ui/skeleton'

const th = 'px-4 py-3 text-start text-small font-semibold text-ink-muted whitespace-nowrap'
const td = 'px-4 py-3 align-top'

/** Every prescription a sale was made on: who wrote it, for whom, what was given, and its photo. */
export function PrescriptionsPage() {
  const { t, i18n } = useTranslation()
  const [search, setSearch] = useState('')
  const [days, setDays] = useState<PrescriptionPeriod>(30)
  const { data, isPending } = useQuery(prescriptionQueries.list({ search, days }))
  const date = new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-PS' : 'en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    numberingSystem: 'latn',
  })

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-display">{t('prescriptions.title')}</h1>
        <p className="mt-1 max-w-2xl text-body text-ink-muted">{t('prescriptions.subtitle')}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t('prescriptions.search')}
          aria-label={t('prescriptions.search')}
          className="w-full max-w-sm"
        />
        <Segmented<`${PrescriptionPeriod}`>
          label={t('prescriptions.period')}
          value={`${days}`}
          onChange={(next) => setDays(Number(next) as PrescriptionPeriod)}
          options={PRESCRIPTION_PERIODS.map((value) => ({
            value: `${value}`,
            label: t(`prescriptions.periods.d${value}`),
          }))}
        />
      </div>

      <div className="relative overflow-x-auto rounded-lg border border-border bg-surface-100 shadow-card">
        <table className="w-full border-collapse text-body">
          <caption className="sr-only">{t('prescriptions.title')}</caption>
          <thead>
            <tr className="border-b border-border">
              <th className={th}>{t('prescriptions.columns.date')}</th>
              <th className={th}>{t('prescriptions.columns.patient')}</th>
              <th className={th}>{t('prescriptions.columns.doctor')}</th>
              <th className={th}>{t('prescriptions.columns.items')}</th>
              <th className={th}>{t('prescriptions.columns.invoice')}</th>
              <th className={th}>{t('prescriptions.columns.image')}</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((item) => (
              <tr key={item.id} className="border-b border-border last:border-0">
                <td className={`${td} tabular whitespace-nowrap`}>
                  {date.format(new Date(item.at))}
                </td>
                <td className={td}>
                  <span className="block font-semibold">{item.patient}</span>
                  {item.patientPhone && (
                    <bdi dir="ltr" className="tabular text-small text-ink-muted">
                      {formatPhone(item.patientPhone)}
                    </bdi>
                  )}
                </td>
                <td className={td}>
                  {item.doctor}
                  {item.note && (
                    <span className="block text-caption text-ink-muted">{item.note}</span>
                  )}
                </td>
                <td className={`${td} text-small`}>{item.items.join('، ') || '—'}</td>
                <td className={td}>
                  {item.invoice ? (
                    <Link
                      to={to(paths.invoiceDetail, { id: item.invoice.id })}
                      className="tabular text-brand-strong hover:underline"
                    >
                      <bdi dir="ltr">{item.invoice.number}</bdi>
                    </Link>
                  ) : (
                    '—'
                  )}
                </td>
                <td className={td}>
                  {item.hasImage ? (
                    <PrescriptionImageButton
                      id={item.id}
                      label={t('prescriptions.openImage', { patient: item.patient })}
                    />
                  ) : (
                    <span className="text-small text-ink-muted">{t('prescriptions.noImage')}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {isPending && <SkeletonRows rows={4} />}
        {data && data.length === 0 && (
          <EmptyState
            icon={<ScrollText className="size-6" />}
            title={search ? t('prescriptions.noMatch') : t('prescriptions.empty')}
            description={search ? undefined : t('prescriptions.emptyHint')}
          />
        )}
      </div>
    </div>
  )
}
