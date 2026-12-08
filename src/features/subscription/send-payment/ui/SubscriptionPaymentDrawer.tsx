import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ImageUp } from 'lucide-react'
import {
  pharmacyQueries,
  sendSubscriptionPayment,
  type SubscriptionPlan,
} from '@/entities/pharmacy'
import { ApiError } from '@/shared/api'
import { formatMoney } from '@/shared/lib/money'
import { Button, buttonVariants } from '@/shared/ui/button'
import { Drawer } from '@/shared/ui/dialog'
import { Field, Input } from '@/shared/ui/field'
import { toast } from '@/shared/ui/toast'

const RECEIPT_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
const RECEIPT_MAX_BYTES = 4 * 1024 * 1024

interface SubscriptionPaymentDrawerProps {
  open: boolean
  onClose: () => void
  plan: SubscriptionPlan & { price: number }
  /** Where to send the money, as the platform wrote it; null when not written yet. */
  transferDetails: string | null
}

/**
 * The manager pays for a plan by hand: she transfers the money, then sends how she paid and a photo
 * of the receipt. The platform checks it and starts the plan.
 */
export function SubscriptionPaymentDrawer({
  open,
  onClose,
  plan,
  transferDetails,
}: SubscriptionPaymentDrawerProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const receiptId = useId()
  const [method, setMethod] = useState('')
  const [receipt, setReceipt] = useState<File | null>(null)
  const [errors, setErrors] = useState<{ method?: string; receipt?: string }>({})

  const send = useMutation({
    mutationFn: () =>
      sendSubscriptionPayment({ plan: plan.key, method: method.trim(), receipt: receipt! }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: pharmacyQueries.subscription().queryKey })
      toast.success(t('subscription.sent'))
      onClose()
    },
    onError: (failure) => {
      const fields = failure instanceof ApiError ? failure.fieldErrors : {}
      const receiptCode = fields['receipt']?.[0]
      const planCode = fields['plan']?.[0]
      if (receiptCode)
        setErrors({
          receipt: t(
            `subscription.errors.${receiptCode === 'receiptSize' ? 'receiptSize' : 'receiptType'}`,
          ),
        })
      else if (planCode === 'pendingExists')
        setErrors({ method: t('subscription.errors.pendingExists') })
      else toast.error(t('validation.serverError'))
    },
  })

  function pick(file: File | undefined) {
    if (!file) return
    if (!RECEIPT_TYPES.includes(file.type))
      return setErrors({ receipt: t('subscription.errors.receiptType') })
    if (file.size > RECEIPT_MAX_BYTES)
      return setErrors({ receipt: t('subscription.errors.receiptSize') })
    setErrors({})
    setReceipt(file)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    // React passes events up through portals: keep this submit from reaching a form the drawer opened from.
    event.stopPropagation()
    const found: typeof errors = {}
    if (!method.trim()) found.method = t('subscription.errors.method')
    if (!receipt) found.receipt = t('subscription.errors.receipt')
    setErrors(found)
    if (!found.method && !found.receipt) send.mutate()
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={t('subscription.title', { plan: t(`settings.plans.${plan.key}.name`) })}
      description={t('subscription.amount', {
        amount: formatMoney(plan.price),
        per: t(plan.per === 'year' ? 'settings.perYear' : 'settings.perMonth'),
      })}
      footer={
        <div className="flex gap-2">
          <Button type="submit" form="subscription-payment" disabled={send.isPending}>
            {t('subscription.send')}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </div>
      }
    >
      <form id="subscription-payment" noValidate onSubmit={submit} className="flex flex-col gap-4">
        <ol className="flex list-decimal flex-col gap-1.5 ps-5 text-body text-ink-muted">
          <li>
            {transferDetails ? (
              <>
                {t('subscription.step1To')}
                <span
                  dir="auto"
                  aria-label={t('subscription.transferDetails')}
                  className="mt-1.5 block whitespace-pre-line rounded-md border border-border bg-surface-0 px-3 py-2 text-ink select-all"
                >
                  {transferDetails}
                </span>
              </>
            ) : (
              t('subscription.step1')
            )}
          </li>
          <li>{t('subscription.step2')}</li>
          <li>{t('subscription.step3')}</li>
        </ol>
        <Field
          label={t('subscription.method')}
          hint={t('subscription.methodHint')}
          error={errors.method}
        >
          {(field) => (
            <Input {...field} value={method} onChange={(event) => setMethod(event.target.value)} />
          )}
        </Field>
        <div className="flex flex-col items-start gap-1.5">
          <span className="text-small font-semibold">{t('subscription.receipt')}</span>
          <label
            htmlFor={receiptId}
            className={buttonVariants({
              variant: 'secondary',
              className:
                'cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-focus',
            })}
          >
            <ImageUp aria-hidden className="size-4" />
            {receipt ? t('subscription.receiptChange') : t('subscription.receiptPick')}
            <input
              id={receiptId}
              type="file"
              accept={RECEIPT_TYPES.join(',')}
              aria-label={t('subscription.receipt')}
              onChange={(event) => pick(event.target.files?.[0])}
              className="sr-only"
            />
          </label>
          {receipt && <bdi className="text-small text-ink-muted">{receipt.name}</bdi>}
          {errors.receipt && (
            <p role="alert" className="text-small text-danger">
              {errors.receipt}
            </p>
          )}
        </div>
      </form>
    </Drawer>
  )
}
