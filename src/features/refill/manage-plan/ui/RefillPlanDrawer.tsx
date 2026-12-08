import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  createRefillPlan,
  refillQueries,
  updateRefillPlan,
  type RefillPlan,
} from '@/entities/dispensing/refill'
import { productQueries } from '@/entities/product'
import { ApiError } from '@/shared/api'
import { Button } from '@/shared/ui/button'
import { Combobox } from '@/shared/ui/combobox'
import { Drawer } from '@/shared/ui/dialog'
import { Field, Input } from '@/shared/ui/field'
import { Switch } from '@/shared/ui/switch'
import { toast } from '@/shared/ui/toast'

const ALL_PRODUCTS = {
  tab: 'all',
  categoryId: null,
  ingredientId: null,
  supplierId: null,
  sort: 'name',
  search: '',
  page: 1,
  perPage: 100,
} as const

/** Common gaps between refills: a week, two, four, a month, two months, three. */
const EVERY = [7, 14, 28, 30, 60, 90]

interface RefillPlanDrawerProps {
  open: boolean
  onClose: () => void
  customer: { id: number; name: string }
  /** Editing this plan; omitted to add one. */
  plan?: RefillPlan | null
}

/** A chronic medicine for a customer: what, every how many days, and when it is next due. */
export function RefillPlanDrawer({ open, onClose, customer, plan }: RefillPlanDrawerProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [productId, setProductId] = useState<number | null>(plan?.product.id ?? null)
  const [everyDays, setEveryDays] = useState(String(plan?.everyDays ?? 30))
  const [nextDue, setNextDue] = useState(plan?.nextDue ?? '')
  const [active, setActive] = useState(plan?.active ?? true)
  const [note, setNote] = useState(plan?.note ?? '')
  const [error, setError] = useState<string | undefined>()
  const { data: products } = useQuery({
    ...productQueries.list(ALL_PRODUCTS),
    enabled: open && !plan,
  })

  const save = useMutation({
    mutationFn: () =>
      plan
        ? updateRefillPlan(plan.id, {
            everyDays: Number(everyDays),
            nextDue,
            active,
            note: note.trim(),
          })
        : createRefillPlan(customer.id, {
            productId: productId ?? 0,
            everyDays: Number(everyDays),
            nextDue,
            note: note.trim(),
          }),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: refillQueries.all })
      toast.success(t('refills.form.saved', { name: saved.product.name }))
      onClose()
    },
    onError: (failure) => {
      const codes = failure instanceof ApiError ? Object.values(failure.fieldErrors).flat() : []
      setError(
        codes.includes('taken')
          ? t('refills.form.taken')
          : codes.includes('range')
            ? t('refills.form.everyRange')
            : t('validation.serverError'),
      )
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    setError(undefined)
    const days = Number(everyDays)
    if (!plan && productId === null) setError(t('refills.form.pickProduct'))
    else if (!Number.isInteger(days) || days < 1 || days > 365)
      setError(t('refills.form.everyRange'))
    else if (plan && !nextDue) setError(t('refills.form.pickDate'))
    else save.mutate()
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={
        plan
          ? t('refills.form.editTitle', { name: plan.product.name })
          : t('refills.form.newTitle', { name: customer.name })
      }
      description={t('refills.form.subtitle')}
      footer={
        <>
          <Button type="submit" form="refill-plan" disabled={save.isPending}>
            {t('refills.form.save')}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      <form id="refill-plan" noValidate onSubmit={submit} className="flex flex-col gap-4">
        {plan ? (
          <p className="font-semibold">{plan.product.name}</p>
        ) : (
          <Field label={t('refills.form.product')}>
            {(field) => (
              <Combobox
                {...field}
                value={productId === null ? null : String(productId)}
                onChange={(next) => setProductId(next === null ? null : Number(next))}
                options={(products?.data ?? []).map((item) => ({
                  value: String(item.id),
                  label: item.name,
                }))}
              />
            )}
          </Field>
        )}
        <Field label={t('refills.form.every')} hint={t('refills.form.everyHint')}>
          {(field) => (
            <span className="flex flex-col gap-2">
              <span className="flex items-center gap-2">
                <Input
                  {...field}
                  value={everyDays}
                  onChange={(event) => setEveryDays(event.target.value)}
                  inputMode="numeric"
                  className="tabular w-20"
                />
                <span className="text-ink-muted">{t('refills.form.days')}</span>
              </span>
              <span className="flex flex-wrap gap-1.5">
                {EVERY.map((days) => (
                  <Button
                    key={days}
                    size="sm"
                    variant={Number(everyDays) === days ? 'primary' : 'secondary'}
                    onClick={() => setEveryDays(String(days))}
                  >
                    {days}
                  </Button>
                ))}
              </span>
            </span>
          )}
        </Field>
        <Field
          label={t('refills.form.nextDue')}
          hint={plan ? undefined : t('refills.form.nextDueHint')}
          optional={!plan}
        >
          {(field) => (
            <Input
              {...field}
              type="date"
              value={nextDue}
              onChange={(event) => setNextDue(event.target.value)}
            />
          )}
        </Field>
        <Field label={t('refills.form.note')} optional>
          {(field) => (
            <Input
              {...field}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={200}
            />
          )}
        </Field>
        {plan && (
          <label className="flex items-center justify-between gap-3 text-body">
            {t('refills.form.active')}
            <Switch checked={active} onChange={(event) => setActive(event.target.checked)} />
          </label>
        )}
        {error && (
          <p role="alert" className="text-small text-danger">
            {error}
          </p>
        )}
      </form>
    </Drawer>
  )
}
