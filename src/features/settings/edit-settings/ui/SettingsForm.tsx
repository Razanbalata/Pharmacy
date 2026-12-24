import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import {
  CityPicker,
  pharmacyQueries,
  updatePharmacyProfile,
  updateSettings,
  type PharmacyProfile,
  type PharmacySettings,
} from '@/entities/pharmacy'
import { isPlatformOwner, planIncludes, useCurrentUser } from '@/entities/session'
import { paths } from '@/shared/config'
import { useErrorText } from '@/shared/lib/forms'
import { Button } from '@/shared/ui/button'
import { Field, Input, Textarea } from '@/shared/ui/field'
import { Segmented } from '@/shared/ui/segmented'
import { Switch } from '@/shared/ui/switch'
import { toast } from '@/shared/ui/toast'
import { LogoPicker } from './LogoPicker'
import { settingsSchema, type SettingsFormInput, type SettingsFormValues } from '../model/schema'

export function SettingsSection({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: ReactNode
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="flex scroll-mt-48 flex-col gap-1 rounded-xl border border-border bg-surface-100 px-4 py-5 shadow-card sm:px-6"
    >
      <h2 id={`${id}-title`} className="pb-3 font-display text-subheading font-semibold">
        {title}
      </h2>
      {children}
    </section>
  )
}

/** One setting: label and hint on the start side, the control on the end side. */
export function SettingRow({
  label,
  hint,
  children,
  htmlFor,
}: {
  label: string
  hint?: string
  children: ReactNode
  htmlFor?: string
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/70 py-3.5">
      <div className="min-w-0">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-body font-semibold text-ink">
            {label}
          </label>
        ) : (
          <p className="text-body font-semibold text-ink">{label}</p>
        )}
        {hint && <p className="mt-0.5 text-caption text-ink-muted">{hint}</p>}
      </div>
      <div className="max-w-full min-w-0">{children}</div>
    </div>
  )
}

function toForm(profile: PharmacyProfile, settings: PharmacySettings): SettingsFormInput {
  return {
    profile: {
      name: profile.name,
      city: profile.city,
      address: profile.address,
      phone: profile.phone,
      licenseNumber: profile.licenseNumber,
    },
    sale: settings.sale,
    stock: settings.stock,
    print: settings.print,
  }
}

interface SettingsFormProps {
  profile: PharmacyProfile
  settings: PharmacySettings
  /** Extra sections (subscription, backup, language) placed after the editable ones. */
  children?: ReactNode
  /** Page title, shown in the sticky bar beside the save button. */
  header?: ReactNode
  /** Section links, shown beside the sections on wide screens. */
  nav?: ReactNode
  /** A section saved on its own (the transfer accounts), placed right after the sale settings. */
  afterSale?: ReactNode
}

/**
 * Pharmacy details and every setting in one form, with one save button.
 * "Unsaved changes" shows as soon as anything differs from what is saved.
 */
export function SettingsForm({
  profile,
  settings,
  children,
  header,
  nav,
  afterSale,
}: SettingsFormProps) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const { data: user } = useCurrentUser()
  const digestIncluded = !user || isPlatformOwner(user) || planIncludes(user, 'digest')
  const form = useForm<SettingsFormInput, unknown, SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    values: toForm(profile, settings),
  })
  const { register, control, formState, handleSubmit } = form

  const mutation = useMutation({
    mutationFn: async ({ profile: details, ...rest }: SettingsFormValues) => {
      await updatePharmacyProfile({ ...details, currency: 'ILS' })
      await updateSettings(rest)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: pharmacyQueries.all })
      toast.success(t('settings.saved'))
    },
  })

  const number = (name: Parameters<typeof register>[0], suffix: string) => (
    <span className="flex items-center gap-2">
      <Input id={name} {...register(name)} inputMode="numeric" className="tabular w-24" />
      <span className="text-small text-ink-muted">{suffix}</span>
    </span>
  )

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => mutation.mutate(values))}
      className="flex flex-col gap-5"
    >
      <div className="sticky top-16 z-10 -mx-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 bg-surface-0/90 px-2 pt-1 pb-3 backdrop-blur">
        <div className="min-w-0">{header}</div>
        <div className="flex items-center gap-3">
          {formState.isDirty && (
            <span className="flex items-center gap-1.5 text-small font-medium text-warning">
              <span aria-hidden className="size-2 rounded-pill bg-warning" />
              {t('settings.unsaved')}
            </span>
          )}
          <Button type="submit" disabled={!formState.isDirty || mutation.isPending}>
            {mutation.isPending ? t('settings.saving') : t('settings.save')}
          </Button>
        </div>
      </div>

      <div className="flex items-start gap-6">
        {nav}
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <SettingsSection id="pharmacy" title={t('settings.sections.pharmacy')}>
            <div className="pb-4">
              <LogoPicker profile={profile} />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label={t('auth.setup.name')}
                error={errorText(formState.errors.profile?.name?.message)}
              >
                {(field) => <Input {...field} {...register('profile.name')} />}
              </Field>
              <Field label={t('auth.setup.license')} optional>
                {(field) => (
                  <Input
                    {...field}
                    {...register('profile.licenseNumber')}
                    dir="ltr"
                    className="text-start"
                  />
                )}
              </Field>
              <Field
                label={t('auth.setup.city')}
                error={errorText(formState.errors.profile?.city?.message)}
              >
                {(field) => (
                  <Controller
                    control={control}
                    name="profile.city"
                    render={({ field: { value, onChange } }) => (
                      <CityPicker {...field} value={value} onChange={onChange} />
                    )}
                  />
                )}
              </Field>
              <Field
                label={t('auth.setup.phone')}
                error={errorText(formState.errors.profile?.phone?.message)}
              >
                {(field) => (
                  <Input
                    {...field}
                    {...register('profile.phone')}
                    dir="ltr"
                    className="text-start"
                  />
                )}
              </Field>
              <Field
                label={t('auth.setup.address')}
                className="sm:col-span-2"
                error={errorText(formState.errors.profile?.address?.message)}
              >
                {(field) => <Input {...field} {...register('profile.address')} />}
              </Field>
            </div>
          </SettingsSection>

          <SettingsSection id="sale" title={t('settings.sections.sale')}>
            <SettingRow label={t('settings.currency')} hint={t('settings.currencyHint')}>
              <span className="text-body">{t('auth.setup.shekel')}</span>
            </SettingRow>
            <SettingRow label={t('settings.paymentMethods')}>
              <div className="flex flex-col gap-2.5 sm:min-w-72">
                <label className="flex items-center gap-2.5">
                  <Switch {...register('sale.paymentMethods.cash')} />
                  {t('settings.cash')}
                </label>
                <label className="flex items-center gap-2.5">
                  <Switch {...register('sale.paymentMethods.bankApp')} />
                  {t('settings.bankApp')}
                </label>
                <label className="flex items-center gap-2.5">
                  <Switch {...register('sale.paymentMethods.credit')} />
                  {t('settings.credit')}
                </label>
              </div>
            </SettingRow>
            <SettingRow
              label={t('settings.debtLimit')}
              hint={t('settings.debtLimitHint')}
              htmlFor="sale.defaultDebtLimit"
            >
              {number('sale.defaultDebtLimit', t('settings.shekel'))}
            </SettingRow>
            <SettingRow
              label={t('settings.returnDays')}
              hint={t('settings.returnDaysHint')}
              htmlFor="sale.returnDays"
            >
              {number('sale.returnDays', t('settings.days'))}
            </SettingRow>
            <SettingRow
              label={t('settings.shifts')}
              hint={t('settings.shiftsHint')}
              htmlFor="sale.shiftsEnabled"
            >
              <Switch id="sale.shiftsEnabled" {...register('sale.shiftsEnabled')} />
            </SettingRow>
            <SettingRow
              label={t('settings.sellByUnit')}
              hint={t('settings.sellByUnitHint')}
              htmlFor="sale.sellByUnit"
            >
              <Switch id="sale.sellByUnit" {...register('sale.sellByUnit')} />
            </SettingRow>
            <SettingRow
              label={t('settings.sellAtZero')}
              hint={t('settings.sellAtZeroHint')}
              htmlFor="sale.sellAtZero"
            >
              <Switch id="sale.sellAtZero" {...register('sale.sellAtZero')} />
            </SettingRow>
            <SettingRow
              label={t('settings.requirePrescription')}
              hint={t('settings.requirePrescriptionHint')}
              htmlFor="sale.requirePrescription"
            >
              <Switch id="sale.requirePrescription" {...register('sale.requirePrescription')} />
            </SettingRow>
            <SettingRow
              label={t('settings.rates')}
              hint={t('settings.ratesHint')}
              htmlFor="sale.rates.usd"
            >
              <span className="flex flex-col gap-2">
                {(['usd', 'jod'] as const).map((currency) => (
                  <span key={currency} className="flex items-center gap-2">
                    <span className="w-16 text-small text-ink-muted">
                      {t(`settings.rateOne.${currency}`)}
                    </span>
                    <Input
                      id={`sale.rates.${currency}`}
                      {...register(`sale.rates.${currency}`)}
                      inputMode="decimal"
                      aria-label={t(`settings.rateLabel.${currency}`)}
                      aria-invalid={formState.errors.sale?.rates?.[currency] ? true : undefined}
                      className="tabular w-24"
                    />
                    <span className="text-small text-ink-muted">{t('settings.shekel')}</span>
                  </span>
                ))}
                {(formState.errors.sale?.rates?.usd || formState.errors.sale?.rates?.jod) && (
                  <span className="text-small text-danger">{t('settings.rateInvalid')}</span>
                )}
              </span>
            </SettingRow>
            <SettingRow label={t('settings.payers')} hint={t('settings.payersHint')}>
              <Link
                to={paths.payers}
                className="text-small font-semibold text-brand-strong hover:underline"
              >
                {t('settings.payersLink')}
              </Link>
            </SettingRow>
          </SettingsSection>

          {afterSale}

          <SettingsSection id="stock" title={t('settings.sections.stock')}>
            <SettingRow label={t('settings.expiryDays')} htmlFor="stock.expiryAlertDays">
              {number('stock.expiryAlertDays', t('settings.days'))}
            </SettingRow>
            <SettingRow
              label={t('settings.minStock')}
              hint={t('settings.minStockHint')}
              htmlFor="stock.defaultMinStock"
            >
              {number('stock.defaultMinStock', t('settings.unitBox'))}
            </SettingRow>
            <SettingRow label={t('settings.fefo')} hint={t('settings.fefoHint')}>
              <span className="text-small font-semibold text-success">
                {t('settings.alwaysOn')}
              </span>
            </SettingRow>
            <SettingRow
              label={t('settings.digest')}
              hint={digestIncluded ? t('settings.digestHint') : t('plan.digestNotIncluded')}
              htmlFor="stock.dailyDigest"
            >
              <Switch
                id="stock.dailyDigest"
                disabled={!digestIncluded}
                {...register('stock.dailyDigest')}
              />
            </SettingRow>
          </SettingsSection>

          <SettingsSection id="print" title={t('settings.sections.print')}>
            <SettingRow label={t('settings.receiptSize')}>
              <Controller
                control={control}
                name="print.receiptSize"
                render={({ field }) => (
                  <Segmented
                    label={t('settings.receiptSize')}
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: '80mm', label: '80 ملم' },
                      { value: '58mm', label: '58 ملم' },
                      { value: 'A4', label: 'A4' },
                    ]}
                  />
                )}
              />
            </SettingRow>
            <SettingRow label={t('settings.autoPrint')} htmlFor="print.autoPrint">
              <Switch id="print.autoPrint" {...register('print.autoPrint')} />
            </SettingRow>
            <SettingRow label={t('settings.footer')} htmlFor="print.footer">
              <Textarea
                id="print.footer"
                {...register('print.footer')}
                className="w-full sm:w-80"
              />
            </SettingRow>
            <SettingRow label={t('settings.labelSize')}>
              <Controller
                control={control}
                name="print.labelSize"
                render={({ field }) => (
                  <Segmented
                    label={t('settings.labelSize')}
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: '38x25', label: '38 × 25' },
                      { value: '50x30', label: '50 × 30' },
                    ]}
                  />
                )}
              />
            </SettingRow>
          </SettingsSection>

          {children}
        </div>
      </div>
    </form>
  )
}
