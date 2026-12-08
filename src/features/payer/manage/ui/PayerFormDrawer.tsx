import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import {
  createPayer,
  PAYER_KINDS,
  payerQueries,
  updatePayer,
  type Payer,
} from '@/entities/dispensing/payer'
import { sessionQueries } from '@/entities/session'
import { applyServerErrors, useErrorText } from '@/shared/lib/forms'
import { isPhoneNumber, normalizePhone } from '@/shared/lib/validation'
import { Button } from '@/shared/ui/button'
import { Drawer } from '@/shared/ui/dialog'
import { Field, Input, Textarea } from '@/shared/ui/field'
import { Switch } from '@/shared/ui/switch'
import { toast } from '@/shared/ui/toast'

const schema = z.object({
  name: z.string().trim().min(1, 'validation.required'),
  kind: z.enum(PAYER_KINDS),
  coverage: z
    .string()
    .trim()
    .refine((value) => {
      const number = Number(value)
      return value !== '' && Number.isFinite(number) && number >= 0 && number <= 100
    }, 'payers.form.coverageRange'),
  phone: z
    .string()
    .trim()
    .refine((value) => value === '' || isPhoneNumber(value), 'payers.form.phoneInvalid'),
  note: z.string().trim(),
  active: z.boolean(),
})
type Values = z.infer<typeof schema>

interface PayerFormDrawerProps {
  open: boolean
  onClose: () => void
  /** Editing this payer; omitted to add one. */
  payer?: Payer | null
}

/** An insurer, company or aid organisation, and the share it usually covers. */
export function PayerFormDrawer({ open, onClose, payer }: PayerFormDrawerProps) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const { register, handleSubmit, formState, setError } = useForm<Values>({
    resolver: zodResolver(schema),
    values: {
      name: payer?.name ?? '',
      kind: payer?.kind ?? 'insurance',
      coverage: payer ? String(payer.coverage) : '',
      phone: payer?.phone ?? '',
      note: payer?.note ?? '',
      active: payer?.active ?? true,
    },
  })

  const save = useMutation({
    mutationFn: (values: Values) => {
      const input = {
        ...values,
        coverage: Number(values.coverage),
        phone: values.phone ? normalizePhone(values.phone) : '',
      }
      return payer ? updatePayer(payer.id, input) : createPayer(input)
    },
    onSuccess: async (saved) => {
      // The menu shows the payers page once there is one.
      await queryClient.invalidateQueries({ queryKey: payerQueries.all })
      await queryClient.invalidateQueries({ queryKey: sessionQueries.all })
      toast.success(t('payers.form.saved', { name: saved.name }))
      onClose()
    },
    onError: (error) => {
      const message = applyServerErrors(error, setError, {
        taken: 'payers.form.nameTaken',
        range: 'payers.form.coverageRange',
      })
      if (message) toast.error(t(message))
    },
  })

  const errors = formState.errors
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={payer ? t('payers.form.editTitle', { name: payer.name }) : t('payers.form.newTitle')}
      footer={
        <>
          <Button type="submit" form="payer-form" disabled={save.isPending}>
            {t('payers.form.save')}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      <form
        id="payer-form"
        noValidate
        onSubmit={handleSubmit((values) => save.mutate(values))}
        className="flex flex-col gap-4"
      >
        <Field label={t('payers.form.name')} error={errorText(errors.name?.message)}>
          {(field) => <Input {...field} {...register('name')} />}
        </Field>
        <Field label={t('payers.form.kind')}>
          {(field) => (
            <select
              {...field}
              {...register('kind')}
              className="h-10 rounded-lg border border-border bg-surface-100 px-3 text-body"
            >
              {PAYER_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {t(`payers.kinds.${kind}`)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field
          label={t('payers.form.coverage')}
          hint={t('payers.form.coverageHint')}
          error={errorText(errors.coverage?.message)}
        >
          {(field) => (
            <span className="flex items-center gap-2">
              <Input
                {...field}
                {...register('coverage')}
                inputMode="decimal"
                className="tabular w-24"
              />
              <span className="text-ink-muted">%</span>
            </span>
          )}
        </Field>
        <Field label={t('payers.form.phone')} error={errorText(errors.phone?.message)} optional>
          {(field) => (
            <Input
              {...field}
              {...register('phone')}
              dir="ltr"
              inputMode="tel"
              className="tabular text-start"
            />
          )}
        </Field>
        <Field label={t('payers.form.note')} optional>
          {(field) => <Textarea {...field} {...register('note')} rows={2} />}
        </Field>
        <label className="flex items-center justify-between gap-3 text-body">
          {t('payers.form.active')}
          <Switch {...register('active')} />
        </label>
      </form>
    </Drawer>
  )
}
