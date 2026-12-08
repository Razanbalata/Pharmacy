import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { productQueries } from '@/entities/product'
import {
  createSupplierReturn,
  SUPPLIER_RETURN_REASONS,
  supplierQueries,
  type Supplier,
  type SupplierReturnReason,
} from '@/entities/supplier'
import { ApiError } from '@/shared/api'
import { formatMonthYear } from '@/shared/lib/date'
import { formatMoney, roundMoney } from '@/shared/lib/money'
import { Button } from '@/shared/ui/button'
import { Combobox } from '@/shared/ui/combobox'
import { Drawer } from '@/shared/ui/dialog'
import { Field, Input } from '@/shared/ui/field'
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

interface DraftLine {
  productId: number
  name: string
  unit: string
  batch: string
  quantity: number
  cost: number
}

interface SupplierReturnDrawerProps {
  open: boolean
  onClose: () => void
  supplier: Pick<Supplier, 'id' | 'name'>
}

/**
 * Goods going back to a supplier: pick the batches and how much of each. They leave stock at their
 * purchase cost, and the supplier's account goes down by the total.
 */
export function SupplierReturnDrawer({ open, onClose, supplier }: SupplierReturnDrawerProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [productId, setProductId] = useState<number | null>(null)
  const [batchCode, setBatchCode] = useState<string | null>(null)
  const [quantity, setQuantity] = useState('1')
  const [lines, setLines] = useState<DraftLine[]>([])
  const [reason, setReason] = useState<SupplierReturnReason>('nearExpiry')
  const [note, setNote] = useState('')
  const [lineError, setLineError] = useState<string | undefined>()
  const [error, setError] = useState<string | undefined>()

  const { data: products } = useQuery({ ...productQueries.list(ALL_PRODUCTS), enabled: open })
  const { data: product } = useQuery({
    ...productQueries.detail(productId ?? 0),
    enabled: open && productId !== null,
  })
  const batches = (product?.batches ?? []).filter((item) => item.quantity > 0)
  const batch = batches.find((item) => item.code === batchCode) ?? batches[0] ?? null
  const taken = (code: string, id: number) =>
    lines
      .filter((line) => line.productId === id && line.batch === code)
      .reduce((sum, line) => sum + line.quantity, 0)
  const total = roundMoney(lines.reduce((sum, line) => sum + line.quantity * line.cost, 0))

  function addLine() {
    setLineError(undefined)
    const amount = Number(quantity)
    if (!product || !batch) return setLineError(t('suppliers.returnGoods.pickProduct'))
    if (!(amount > 0)) return setLineError(t('suppliers.returnGoods.positive'))
    if (amount + taken(batch.code, product.id) > batch.quantity + 0.00005) {
      return setLineError(t('suppliers.returnGoods.tooMuch'))
    }
    setLines((current) => [
      ...current,
      {
        productId: product.id,
        name: product.name,
        unit: product.unit,
        batch: batch.code,
        quantity: amount,
        cost: batch.cost ?? 0,
      },
    ])
    setQuantity('1')
    setError(undefined)
  }

  const save = useMutation({
    mutationFn: () =>
      createSupplierReturn(supplier.id, {
        reason,
        note: note.trim(),
        lines: lines.map(({ productId: id, batch: code, quantity: amount }) => ({
          productId: id,
          batch: code,
          quantity: amount,
        })),
      }),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: supplierQueries.all })
      await queryClient.invalidateQueries({ queryKey: productQueries.all })
      toast.success(
        t('suppliers.returnGoods.saved', {
          number: result.number,
          amount: formatMoney(result.total),
        }),
      )
      setLines([])
      setNote('')
      onClose()
    },
    onError: (failure) => {
      const tooMuch =
        failure instanceof ApiError &&
        Object.values(failure.fieldErrors).some((codes) => codes.includes('tooMuch'))
      setError(tooMuch ? t('suppliers.returnGoods.tooMuch') : t('validation.serverError'))
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    setError(undefined)
    if (lines.length === 0) setError(t('suppliers.returnGoods.needLines'))
    else save.mutate()
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={t('suppliers.returnGoods.title', { name: supplier.name })}
      description={t('suppliers.returnGoods.subtitle')}
      footer={
        <div className="flex w-full flex-col gap-3">
          <div className="flex items-center justify-between text-body">
            <span className="text-ink-muted">{t('suppliers.returnGoods.total')}</span>
            <span className="tabular font-display text-title">{formatMoney(total)} ₪</span>
          </div>
          {error && (
            <p role="alert" className="text-small text-danger">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" form="supplier-return" disabled={save.isPending}>
              {t('suppliers.returnGoods.save')}
            </Button>
            <Button variant="ghost" onClick={onClose}>
              {t('common.cancel')}
            </Button>
          </div>
        </div>
      }
    >
      <form id="supplier-return" noValidate onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
          <Field label={t('suppliers.returnGoods.product')}>
            {(field) => (
              <Combobox
                {...field}
                value={productId === null ? null : String(productId)}
                onChange={(next) => {
                  setProductId(next === null ? null : Number(next))
                  setBatchCode(null)
                  setLineError(undefined)
                }}
                options={(products?.data ?? []).map((item) => ({
                  value: String(item.id),
                  label: item.name,
                  meta: `${item.quantity} ${item.unit}`,
                }))}
              />
            )}
          </Field>
          {product && batches.length === 0 && (
            <p className="text-small text-ink-muted">{t('suppliers.returnGoods.noBatches')}</p>
          )}
          {batches.length > 0 && (
            <Field label={t('suppliers.returnGoods.batch')}>
              {(field) => (
                <select
                  {...field}
                  value={batch?.code ?? ''}
                  onChange={(event) => setBatchCode(event.target.value)}
                  className="h-10 rounded-lg border border-border bg-surface-100 px-3 text-body"
                >
                  {batches.map((item) => (
                    <option key={item.code} value={item.code}>
                      {t('suppliers.returnGoods.batchOption', {
                        batch: item.code,
                        expiry: formatMonthYear(item.expiry),
                        quantity: item.quantity,
                        unit: product?.unit ?? '',
                      })}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          )}
          <Field label={t('suppliers.returnGoods.quantity')} error={lineError}>
            {(field) => (
              <span className="flex flex-wrap items-center gap-2">
                <Input
                  {...field}
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  inputMode="decimal"
                  className="tabular w-24"
                />
                <span className="text-ink-muted">{product?.unit}</span>
                <Button size="sm" variant="secondary" onClick={addLine}>
                  {t('suppliers.returnGoods.add')}
                </Button>
              </span>
            )}
          </Field>
        </div>

        <section aria-label={t('suppliers.returnGoods.lines')} className="flex flex-col gap-2">
          <h3 className="text-small font-semibold">{t('suppliers.returnGoods.lines')}</h3>
          {lines.length === 0 ? (
            <p className="text-small text-ink-muted">{t('suppliers.returnGoods.empty')}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
              {lines.map((line, index) => (
                <li key={`${line.batch}-${index}`} className="flex items-start gap-3 px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{line.name}</span>
                    <span className="tabular block text-small text-ink-muted">
                      {t('suppliers.returnGoods.lineText', {
                        quantity: line.quantity,
                        unit: line.unit,
                        batch: line.batch,
                        amount: formatMoney(roundMoney(line.quantity * line.cost)),
                      })}
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label={t('suppliers.returnGoods.remove', { name: line.name })}
                    onClick={() =>
                      setLines((current) => current.filter((_, position) => position !== index))
                    }
                    className="rounded-md p-1 text-ink-muted hover:bg-surface-200 hover:text-danger"
                  >
                    <X aria-hidden className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-small font-semibold">
            {t('suppliers.returnGoods.reason')}
          </legend>
          <div className="flex flex-wrap gap-2">
            {SUPPLIER_RETURN_REASONS.map((item) => (
              <label
                key={item}
                className="flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-body has-checked:border-brand has-checked:bg-brand-soft"
              >
                <input
                  type="radio"
                  name="supplier-return-reason"
                  checked={reason === item}
                  onChange={() => setReason(item)}
                  className="accent-brand"
                />
                {t(`suppliers.returnGoods.reasons.${item}`)}
              </label>
            ))}
          </div>
        </fieldset>

        <Field label={t('suppliers.returnGoods.note')} optional>
          {(field) => (
            <Input {...field} value={note} onChange={(event) => setNote(event.target.value)} />
          )}
        </Field>
      </form>
    </Drawer>
  )
}
