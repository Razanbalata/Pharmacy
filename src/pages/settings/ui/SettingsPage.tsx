import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import {
  backupDownloadUrl,
  pharmacyQueries,
  type SubscriptionPlan,
  type SubscriptionPlanKey,
} from '@/entities/pharmacy'
import { backupHealth, type BackupHealth } from '@/entities/platform/backup'
import { useCurrentUser } from '@/entities/session'
import { SettingRow, SettingsForm, SettingsSection } from '@/features/settings/edit-settings'
import { SubscriptionPaymentDrawer } from '@/features/subscription/send-payment'
import { LanguageSwitcher } from '@/features/switch-language'
import { ThemeSwitcher } from '@/features/switch-theme'
import { cn } from '@/shared/lib/cn'
import { Button, buttonVariants } from '@/shared/ui/button'
import { formatMoney } from '@/shared/lib/money'
import { daysUntil } from '@/shared/lib/date'
import { PageSkeleton } from '@/shared/ui/skeleton'
import { useActiveSection } from '../model/useActiveSection'
import { PaymentAccountsSection } from './PaymentAccountsSection'
import { SubscriptionReceipts } from './SubscriptionReceipts'

const SECTIONS = [
  'pharmacy',
  'sale',
  'accounts',
  'stock',
  'print',
  'plan',
  'backup',
  'look',
] as const
function PlanSection() {
  const { t } = useTranslation()
  const { data: user } = useCurrentUser()
  const { data: subscription } = useQuery(pharmacyQueries.subscription())
  const [paying, setPaying] = useState<(SubscriptionPlan & { price: number }) | null>(null)
  const pharmacy = user && 'pharmacy' in user ? user.pharmacy : null
  const pending = subscription?.payments.find((payment) => payment.status === 'pending')
  const latest = subscription?.payments[0]
  const planName = (key: SubscriptionPlanKey) => t(`settings.plans.${key}.name`)
  return (
    <SettingsSection id="plan" title={t('settings.sections.plan')}>
      {pharmacy?.plan === 'trial' && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/25 bg-warning-soft px-4 py-3 text-body font-medium text-warning">
          <span>{t('settings.trial', { days: Math.max(0, daysUntil(pharmacy.planEndsAt)) })}</span>
        </div>
      )}
      {pharmacy && pharmacy.plan !== 'trial' && (
        <p className="mb-4 rounded-lg border border-success/25 bg-success-soft px-4 py-3 text-body font-medium text-success">
          {t('subscription.current', {
            plan: planName(pharmacy.plan),
            date: pharmacy.planEndsAt.split('-').reverse().join('/'),
          })}
        </p>
      )}
      {pending ? (
        <output className="mb-4 block rounded-lg border border-info/25 bg-info-soft px-4 py-3 text-body text-info">
          {t('subscription.pending', { plan: planName(pending.plan) })}
        </output>
      ) : (
        latest?.status === 'rejected' && (
          <p className="mb-4 rounded-lg border border-danger/25 bg-danger-soft px-4 py-3 text-body text-danger">
            {t('subscription.rejected', { reason: latest.rejectionReason ?? '' })}
          </p>
        )
      )}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {(subscription?.plans ?? []).map((plan) => (
          <div
            key={plan.key}
            className={cn(
              'flex flex-col rounded-xl border p-5 text-small',
              plan.key === 'pro' ? 'border-2 border-brand bg-brand-soft/30' : 'border-border',
            )}
          >
            <p className="flex items-center gap-2 font-display text-body-strong">
              {planName(plan.key)}
              {plan.key === 'pro' && (
                <span className="rounded-pill bg-brand-soft px-2 text-caption text-brand-strong">
                  {t('settings.recommended')}
                </span>
              )}
            </p>
            <p className="tabular my-1.5 text-subheading">
              {plan.price === null
                ? t('settings.priceSoon')
                : `${formatMoney(plan.price)} ₪ ${t(plan.per === 'year' ? 'settings.perYear' : 'settings.perMonth')}`}
            </p>
            <p className="grow text-ink-muted">{t(`settings.plans.${plan.key}.features`)}</p>
            {plan.price !== null && !pending && (
              <Button
                size="sm"
                variant={plan.key === 'pro' ? 'primary' : 'secondary'}
                className="mt-4 self-start"
                onClick={() => setPaying({ ...plan, price: plan.price as number })}
              >
                {t('subscription.choose', { plan: planName(plan.key) })}
              </Button>
            )}
          </div>
        ))}
      </div>
      {subscription?.plans.some((plan) => plan.price === null) && (
        <p className="pt-2 text-caption text-ink-muted">{t('settings.pricesNote')}</p>
      )}
      <p className="pt-3 text-caption text-ink-muted">
        {t('subscription.howItWorks', { days: pharmacy?.graceDays ?? 3 })}
      </p>
      {subscription && (
        <SubscriptionReceipts
          payments={subscription.payments}
          pharmacyName={pharmacy?.name ?? ''}
        />
      )}
      {/* The plans sit inside the settings form; the payment form opens outside it, as forms cannot nest. */}
      {paying &&
        createPortal(
          <SubscriptionPaymentDrawer
            open
            onClose={() => setPaying(null)}
            plan={paying}
            transferDetails={subscription?.transferDetails ?? null}
          />,
          document.body,
        )}
    </SettingsSection>
  )
}

const AUTO_HEALTH: Record<BackupHealth, string> = {
  fresh: 'text-success',
  late: 'text-danger',
  none: 'text-ink-muted',
}

function BackupSection({
  lastBackupAt,
  lastAutoBackupAt,
}: {
  lastBackupAt: string | null
  lastAutoBackupAt: string | null
}) {
  const { t, i18n } = useTranslation()
  const format = (value: string | null) =>
    value
      ? new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-PS' : 'en-GB', {
          dateStyle: 'medium',
          timeStyle: 'short',
          numberingSystem: 'latn',
        }).format(new Date(value))
      : '—'
  const health = backupHealth(lastAutoBackupAt)
  return (
    <SettingsSection id="backup" title={t('settings.sections.backup')}>
      <SettingRow
        label={t('settings.autoBackup')}
        hint={
          lastAutoBackupAt
            ? t('settings.autoBackupHint', { when: format(lastAutoBackupAt) })
            : t('settings.autoBackupNone')
        }
      >
        <span className={cn('text-small font-semibold', AUTO_HEALTH[health])}>
          {t(`settings.autoHealth.${health}`)}
        </span>
      </SettingRow>
      <SettingRow
        label={t('settings.download')}
        hint={t('settings.downloadHint', { when: format(lastBackupAt) })}
      >
        <a href={backupDownloadUrl} className={buttonVariants({ variant: 'secondary' })}>
          {t('settings.downloadCta')}
        </a>
      </SettingRow>
    </SettingsSection>
  )
}

function LookSection() {
  const { t } = useTranslation()
  return (
    <SettingsSection id="look" title={t('settings.sections.look')}>
      <SettingRow label={t('language.label')} hint={t('settings.languageHint')}>
        <LanguageSwitcher />
      </SettingRow>
      <SettingRow label={t('theme.label')}>
        <ThemeSwitcher />
      </SettingRow>
    </SettingsSection>
  )
}

export function SettingsPage() {
  const { t } = useTranslation()
  const profile = useQuery(pharmacyQueries.profile())
  const settings = useQuery(pharmacyQueries.settings())
  const active = useActiveSection(SECTIONS, 200)

  if (!profile.data || !settings.data) return <PageSkeleton variant="form" />

  return (
    <SettingsForm
      profile={profile.data}
      settings={settings.data}
      afterSale={<PaymentAccountsSection />}
      header={
        <>
          <h1 className="font-display text-display">{t('settings.title')}</h1>
          <p className="mt-1 text-body text-ink-muted">{t('settings.subtitle')}</p>
        </>
      }
      nav={
        <nav
          aria-label={t('settings.title')}
          className="sticky top-44 hidden w-56 shrink-0 flex-col gap-0.5 rounded-xl border border-border bg-surface-100 p-2 shadow-card lg:flex"
        >
          {SECTIONS.map((section) => (
            <a
              key={section}
              href={`#${section}`}
              aria-current={active === section ? 'location' : undefined}
              className={cn(
                'rounded-lg px-3 py-2 text-body transition-colors',
                active === section
                  ? 'bg-brand-soft font-semibold text-brand-strong'
                  : 'text-ink/85 hover:bg-surface-200 hover:text-ink',
              )}
            >
              {t(`settings.sections.${section}`)}
            </a>
          ))}
        </nav>
      }
    >
      <PlanSection />
      <BackupSection
        lastBackupAt={settings.data.backup.lastBackupAt}
        lastAutoBackupAt={settings.data.backup.lastAutoBackupAt ?? null}
      />
      <LookSection />
    </SettingsForm>
  )
}
