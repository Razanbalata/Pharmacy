import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  backupHealth,
  backupLink,
  backupQueries,
  createBackup,
  formatBytes,
  type BackupHealth,
} from '@/entities/platform/backup'
import { AutomationTester } from '@/features/platform/test-automation'
import { cn } from '@/shared/lib/cn'
import { Button, buttonVariants } from '@/shared/ui/button'
import { SkeletonRows } from '@/shared/ui/skeleton'
import { toast } from '@/shared/ui/toast'

const HEALTH: Record<BackupHealth, string> = {
  fresh: 'bg-success-soft text-success',
  late: 'bg-danger-soft text-danger',
  none: 'bg-warning-soft text-warning',
}

/**
 * The nightly copy of the whole system: when the last one was made, a copy now, and the copies still on the
 * server. The real copies are the ones that reach Telegram every night; the server keeps three until a deploy.
 */
export function PlatformBackupsPage() {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()
  const { data, isPending } = useQuery(backupQueries.overview())
  const [links, setLinks] = useState<Record<string, string>>({})
  const date = new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-PS' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    numberingSystem: 'latn',
  })

  const make = useMutation({
    mutationFn: createBackup,
    onSuccess: async (made) => {
      setLinks((current) => ({ ...current, [made.name]: made.url }))
      await queryClient.invalidateQueries({ queryKey: backupQueries.all })
      toast.success(t('backups.made'))
    },
    onError: () => toast.error(t('validation.serverError')),
  })
  const link = useMutation({
    mutationFn: backupLink,
    onSuccess: (url, name) => setLinks((current) => ({ ...current, [name]: url })),
    onError: () => toast.error(t('backups.gone')),
  })

  const latest = data?.latest ?? null
  const health = backupHealth(latest?.at)

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-display">{t('backups.title')}</h1>
      </div>

      <div className="max-w-3xl">
        <h2 className="font-display text-title">{t('backups.section')}</h2>
        <p className="mt-1 text-body text-ink-muted">{t('backups.subtitle')}</p>
      </div>

      <section
        aria-labelledby="backups-latest"
        className="flex max-w-3xl flex-col gap-4 rounded-lg border border-border bg-surface-100 p-5 shadow-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="backups-latest" className="font-display text-body-strong">
            {t('backups.latest')}
          </h2>
          {!isPending && (
            <span className={cn('rounded-pill px-2.5 py-0.5 text-caption', HEALTH[health])}>
              {t(`backups.health.${health}`)}
            </span>
          )}
        </div>
        {isPending ? (
          <SkeletonRows rows={2} />
        ) : latest ? (
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                ['when', date.format(new Date(latest.at))],
                ['size', formatBytes(latest.bytes)],
                ['tables', String(latest.tables)],
                ['rows', latest.rows.toLocaleString('en')],
              ] as const
            ).map(([key, value]) => (
              <div key={key} className="rounded-md bg-surface-0 px-3 py-2">
                <dt className="text-caption text-ink-muted">{t(`backups.${key}`)}</dt>
                <dd className="tabular text-body-strong">{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-small text-ink-muted">{t('backups.noneYet')}</p>
        )}
        {health === 'late' && (
          <p className="rounded-md bg-danger-soft px-3 py-2 text-small text-danger">
            {t('backups.lateHint')}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={() => make.mutate()} disabled={make.isPending}>
            {make.isPending ? t('backups.making') : t('backups.makeNow')}
          </Button>
          <span className="text-caption text-ink-muted">{t('backups.makeHint')}</span>
        </div>
      </section>

      <section aria-labelledby="backups-files" className="flex max-w-3xl flex-col gap-3">
        <div>
          <h2 id="backups-files" className="font-display text-body-strong">
            {t('backups.onServer')}
          </h2>
          <p className="mt-0.5 text-small text-ink-muted">{t('backups.onServerHint')}</p>
        </div>
        {data && data.files.length === 0 && (
          <p className="text-small text-ink-muted">{t('backups.noFiles')}</p>
        )}
        {data && data.files.length > 0 && (
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface-100">
            {data.files.map((file) => (
              <li key={file.name} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span dir="ltr" className="tabular min-w-0 flex-1 truncate text-small">
                  {file.name}
                </span>
                <span className="tabular text-caption text-ink-muted">
                  {formatBytes(file.bytes)}
                </span>
                {links[file.name] ? (
                  <a
                    href={links[file.name]}
                    download={file.name}
                    className={buttonVariants({ size: 'sm' })}
                  >
                    <Download aria-hidden className="size-4" />
                    {t('backups.download')}
                  </a>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => link.mutate(file.name)}
                    disabled={link.isPending}
                    aria-label={t('backups.prepareOf', { name: file.name })}
                  >
                    {t('backups.prepare')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="automation-test" className="flex max-w-3xl flex-col gap-3">
        <div>
          <h2 id="automation-test" className="font-display text-title">
            {t('automationTest.title')}
          </h2>
          <p className="mt-0.5 text-small text-ink-muted">{t('automationTest.subtitle')}</p>
        </div>
        <AutomationTester />
      </section>
    </div>
  )
}
