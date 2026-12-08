import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  PAYER_SETTLE_METHODS,
  payerQueries,
  settlePayer,
  type Payer,
  type PayerSettleMethod,
} from '@/entities/dispensing/payer'
import { ApiError } from '@/shared/api'
import { formatMoney, roundMoney } from '@/shared/lib/money'
import { Button } from '@/shared/ui/button'
import { Drawer } from '@/shared/ui/dialog'
import { Field, Input } from '@/shared/ui/field'
import { Segmented } from '@/shared/ui/segmented'
import { toast } from '@/shared/ui/toast'

interface PayerSettlementDrawerProps {
  open: boolean
  onClose: () => void
  payer: Pick<Payer, 'id' | 'name' | 'balance'>
}

/** Money a payer paid against what it owes from the sales it covered. */
export function PayerSettlementDrawer({ open, onClose, payer }: PayerSettlementDrawerProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [amount, setAmount] = useState(payer.balance > 0 ? String(payer.balance) : '')
  const [method, setMethod] = useState<PayerSettleMethod>('bank')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | undefined>()
  const value = Number(amount)

  const save = useMutation({
    mutationFn: () => settlePayer(payer.id, { amount: value, method, note: note.trim() }),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: payerQueries.all })
      toast.success(
        t('payers.settle.saved', { amount: formatMoney(value), reference: result.reference }),
      )
      onClose()
    },
    onError: (failure) => {
      const code = failure instanceof ApiError ? failure.fieldErrors.amount?.[0] : undefined
      setError(code === 'tooMuch' ? t('payers.settle.tooMuch') : t('validation.serverError'))
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    setError(undefined)
    if (!(value > 0)) setError(t('payers.settle.positive'))
    else if (value > payer.balance + 0.001) setError(t('payers.settle.tooMuch'))
    else save.mutate()
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={t('payers.settle.title', { name: payer.name })}
      description={t('payers.settle.subtitle', { amount: formatMoney(payer.balance) })}
      footer={
        <div className="flex w-full flex-col gap-3">
          <div className="flex items-center justify-between text-body">
            <span className="text-ink-muted">{t('payers.settle.after')}</span>
            <span className="tabular font-display text-title">
              {formatMoney(Math.max(0, roundMoney(payer.balance - (value || 0))))} ₪
            </span>
          </div>
          <div className="flex gap-2">
            <Button type="submit" form="payer-settlement" disabled={save.isPending}>
              {t('payers.settle.save')}
            </Button>
            <Button variant="ghost" onClick={onClose}>
              {t('common.cancel')}
            </Button>
          </div>
        </div>
      }
    >
      <form id="payer-settlement" noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Field label={t('payers.settle.amount')} error={error}>
          {(field) => (
            <span className="flex items-center gap-2">
              <Input
                {...field}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                inputMode="decimal"
                className="tabular w-36 text-title"
              />
              <span className="text-ink-muted">₪</span>
            </span>
          )}
        </Field>
        <div className="flex flex-col gap-2">
          <span className="text-small font-semibold">{t('payers.settle.method')}</span>
          <Segmented<PayerSettleMethod>
            label={t('payers.settle.method')}
            value={method}
            onChange={setMethod}
            options={PAYER_SETTLE_METHODS.map((item) => ({
              value: item,
              label: t(`payers.methods.${item}`),
            }))}
          />
        </div>
        <Field label={t('payers.settle.note')} optional>
          {(field) => (
            <Input {...field} value={note} onChange={(event) => setNote(event.target.value)} />
          )}
        </Field>
      </form>
    </Drawer>
  )
}
