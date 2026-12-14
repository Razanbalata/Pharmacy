import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import {
  createPaymentAccount,
  PAYMENT_ACCOUNT_KINDS,
  paymentAccountQueries,
  updatePaymentAccount,
  type PaymentAccount,
} from '@/entities/payment-account'
import { applyServerErrors, useErrorText } from '@/shared/lib/forms'
import { Button } from '@/shared/ui/button'
import { Drawer } from '@/shared/ui/dialog'
import { Field, Input, Textarea } from '@/shared/ui/field'
import { Switch } from '@/shared/ui/switch'
import { toast } from '@/shared/ui/toast'

const schema = z.object({
  kind: z.enum(PAYMENT_ACCOUNT_KINDS),
  name: z.string().trim().min(1, 'validation.required').max(60),
  holder: z.string().trim().max(80),
  number: z.string().trim().max(60),
  note: z.string().trim().max(200),
  onReceipt: z.boolean(),
  active: z.boolean(),
})
type Values = z.infer<typeof schema>

interface PaymentAccountFormDrawerProps {
  open: boolean
  onClose: () => void
  /** Editing this account; omitted to add one. */
  account?: PaymentAccount | null
}

/** A wallet or bank account the pharmacy receives transfers on and pays suppliers from. */
export function PaymentAccountFormDrawer({
  open,
  onClose,
  account,
}: PaymentAccountFormDrawerProps) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const { register, handleSubmit, formState, setError } = useForm<Values>({
    resolver: zodResolver(schema),
    values: {
      kind: account?.kind ?? 'wallet',
      name: account?.name ?? '',
      holder: account?.holder ?? '',
      number: account?.number ?? '',
      note: account?.note ?? '',
      onReceipt: account?.onReceipt ?? true,
      active: account?.active ?? true,
    },
  })

  const save = useMutation({
    mutationFn: (values: Values) =>
      account ? updatePaymentAccount(account.id, values) : createPaymentAccount(values),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: paymentAccountQueries.all })
      toast.success(t('paymentAccounts.form.saved', { name: saved.name }))
      onClose()
    },
    onError: (error) => {
      const message = applyServerErrors(error, setError, { taken: 'paymentAccounts.form.taken' })
      if (message) toast.error(t(message))
    },
  })

  const errors = formState.errors
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={
        account
          ? t('paymentAccounts.form.editTitle', { name: account.name })
          : t('paymentAccounts.form.newTitle')
      }
      footer={
        <>
          <Button type="submit" form="payment-account-form" disabled={save.isPending}>
            {t('paymentAccounts.form.save')}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      <form
        id="payment-account-form"
        noValidate
        onSubmit={handleSubmit((values) => save.mutate(values))}
        className="flex flex-col gap-4"
      >
        <Field label={t('paymentAccounts.form.kind')}>
          {(field) => (
            <select
              {...field}
              {...register('kind')}
              className="h-10 rounded-lg border border-border bg-surface-100 px-3 text-body"
            >
              {PAYMENT_ACCOUNT_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {t(`paymentAccounts.kinds.${kind}`)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label={t('paymentAccounts.form.name')} error={errorText(errors.name?.message)}>
          {(field) => (
            <Input
              {...field}
              {...register('name')}
              placeholder={t('paymentAccounts.form.namePlaceholder')}
            />
          )}
        </Field>
        <Field label={t('paymentAccounts.form.holder')} optional>
          {(field) => <Input {...field} {...register('holder')} />}
        </Field>
        <Field
          label={t('paymentAccounts.form.number')}
          hint={t('paymentAccounts.form.numberHint')}
          optional
        >
          {(field) => (
            <Input {...field} {...register('number')} dir="ltr" className="tabular text-start" />
          )}
        </Field>
        <Field label={t('paymentAccounts.form.note')} optional>
          {(field) => <Textarea {...field} {...register('note')} rows={2} />}
        </Field>
        <label className="flex items-center justify-between gap-3 text-body">
          <span className="flex flex-col">
            {t('paymentAccounts.form.onReceipt')}
            <span className="text-caption text-ink-muted">
              {t('paymentAccounts.form.onReceiptHint')}
            </span>
          </span>
          <Switch {...register('onReceipt')} />
        </label>
        <label className="flex items-center justify-between gap-3 text-body">
          {t('paymentAccounts.form.active')}
          <Switch {...register('active')} />
        </label>
      </form>
    </Drawer>
  )
}
