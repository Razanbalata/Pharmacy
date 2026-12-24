import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cartTotals, useCart } from '@/entities/cart'
import {
  SALE_PAYMENT_METHODS,
  createSale,
  type ForeignCurrency,
  invoiceQueries,
  type Invoice,
  type SalePaymentMethod,
} from '@/entities/invoice'
import { payerQueries } from '@/entities/dispensing/payer'
import { AccountPicker } from '@/entities/payment-account'
import { pharmacyQueries } from '@/entities/pharmacy'
import { uploadPrescriptionImage } from '@/entities/dispensing/prescription'
import { productQueries, takeFromTill } from '@/entities/product'
import { sessionQueries, useCurrentUser } from '@/entities/session'
import { shiftQueries } from '@/entities/shift'
import { ApiError } from '@/shared/api'
import { outbox, useOnlineStatus } from '@/shared/lib/offline'
import { cn } from '@/shared/lib/cn'
import { formatMoney, roundMoney } from '@/shared/lib/money'
import { whatsappLink } from '@/shared/lib/validation'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { Field, Input } from '@/shared/ui/field'
import { Segmented } from '@/shared/ui/segmented'
import { toast } from '@/shared/ui/toast'
import { OFFLINE_SALE, makeOfflineSale, soldBase } from '../model/offline-sale'

interface PaymentDialogProps {
  open: boolean
  onClose: () => void
  /** `print` asks the receipt to print itself once it is on screen. */
  onPaid: (invoice: Invoice, options: { print: boolean }) => void
}

/** Exact, then the next round notes a customer is likely to hand over. */
function quickAmounts(total: number): number[] {
  const steps = [
    total,
    Math.ceil(total / 10) * 10,
    Math.ceil(total / 50) * 50,
    Math.ceil(total / 100) * 100,
  ]
  return steps.filter((amount, index) => amount >= total && steps.indexOf(amount) === index)
}

export function PaymentDialog({ open, onClose, onPaid }: PaymentDialogProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { data: user } = useCurrentUser()
  const { data: settings } = useQuery(pharmacyQueries.settings())
  const { data: current } = useQuery(shiftQueries.current())
  const online = useOnlineStatus()
  // One id for this sale, however many times it is sent: the server saves it once.
  const [clientId] = useState(() => crypto.randomUUID())
  const { lines, discount, customer, clear, label } = useCart()
  const totals = cartTotals(lines, discount)
  const saleTotal = totals.total
  const { data: payers = [] } = useQuery({ ...payerQueries.options(), enabled: open && online })
  const [payerId, setPayerId] = useState<number | null>(null)
  const [payerAmount, setPayerAmount] = useState('')
  const [payerMember, setPayerMember] = useState('')
  const payerValue = Number(payerAmount) || 0
  const payerPart = payerId === null ? 0 : roundMoney(Math.min(Math.max(payerValue, 0), saleTotal))
  /** What the patient pays here: the sale less the payer's part. */
  const total = roundMoney(saleTotal - payerPart)

  const [method, setMethod] = useState<SalePaymentMethod>('cash')
  const [received, setReceived] = useState(String(saleTotal))
  const rates = settings?.sale.rates
  const currencies = (['USD', 'JOD'] as const).filter(
    (code) => (code === 'USD' ? rates?.usd : rates?.jod) != null,
  )
  const [currency, setCurrency] = useState<'ILS' | ForeignCurrency>('ILS')
  const [foreignAmount, setForeignAmount] = useState('')
  const rate = currency === 'USD' ? rates?.usd : currency === 'JOD' ? rates?.jod : null
  const [mixedCash, setMixedCash] = useState('')
  const [mixedBank, setMixedBank] = useState('')
  const [accountId, setAccountId] = useState<number | null>(null)
  const [approved, setApproved] = useState(false)
  const [print, setPrint] = useState<boolean | null>(null)
  const [send, setSend] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [rx, setRx] = useState({ doctor: '', patient: '', patientPhone: '', note: '' })
  const [rxImage, setRxImage] = useState<File | null>(null)
  const autoPrint = print ?? settings?.print.autoPrint ?? true

  const foreignValue = Number(foreignAmount) || 0
  // Handed over in dollars or dinars: what that is worth in shekels, for the change.
  const receivedValue =
    currency !== 'ILS' && rate ? roundMoney(foreignValue * rate) : Number(received) || 0
  const cashPart = Number(mixedCash) || 0
  const bankPart = Number(mixedBank) || 0
  const creditPart =
    method === 'credit'
      ? total
      : method === 'mixed' && customer
        ? roundMoney(total - cashPart - bankPart)
        : 0
  const remaining =
    method === 'mixed' ? roundMoney(total - cashPart - bankPart - Math.max(0, creditPart)) : 0
  const debtAfter = customer ? roundMoney(customer.debt + Math.max(0, creditPart)) : 0
  const over = customer ? roundMoney(debtAfter - customer.debtLimit) : 0
  const isManager = user && 'pharmacy' in user && user.role === 'manager'

  const patientPayment = (() => {
    if (method === 'cash') {
      const cash = { cash: total, bank: 0, credit: 0, received: receivedValue }
      return currency !== 'ILS' && rate ? { ...cash, currency, foreign: foreignValue, rate } : cash
    }
    if (method === 'bank') return { cash: 0, bank: total, credit: 0, received: 0 }
    if (method === 'credit') return { cash: 0, bank: 0, credit: total, received: 0 }
    return { cash: cashPart, bank: bankPart, credit: Math.max(0, creditPart), received: cashPart }
  })()
  const withAccount =
    patientPayment.bank > 0 && accountId !== null
      ? { ...patientPayment, accountId }
      : patientPayment
  const payment = payerPart > 0 ? { ...withAccount, payer: payerPart } : withAccount

  function choosePayer(id: number | null) {
    setPayerId(id)
    const chosen = payers.find((item) => item.id === id)
    const share = chosen ? roundMoney((saleTotal * chosen.coverage) / 100) : 0
    setPayerAmount(chosen ? String(share) : '')
    setReceived(String(roundMoney(saleTotal - share)))
    setError(null)
  }

  const rxLines = lines.filter((line) => line.prescription)
  const rxFilled = rx.doctor.trim() !== '' && rx.patient.trim() !== ''
  const rxPartial = !rxFilled && (rx.doctor.trim() !== '' || rx.patient.trim() !== '')
  // Offline, the sale already happened at the counter; the server does not refuse it for this.
  const rxMissing =
    rxLines.length > 0 && online && Boolean(settings?.sale.requirePrescription) && !rxFilled
  const prescription = rxLines.length > 0 && rxFilled ? rx : undefined

  const needsCredit = method === 'credit' || (method === 'mixed' && creditPart > 0)
  const payerInvalid = payerId !== null && (payerValue <= 0 || payerValue > saleTotal)
  const blocked =
    payerInvalid ||
    (!online && payerId !== null) ||
    rxMissing ||
    rxPartial ||
    (!online && needsCredit) ||
    (method === 'cash' && receivedValue < total) ||
    ((method === 'credit' || (method === 'mixed' && creditPart > 0)) &&
      (!customer || !customer.creditAllowed)) ||
    (method === 'mixed' && (remaining !== 0 || creditPart < 0)) ||
    (over > 0 && Math.max(0, creditPart) > 0 && !approved)

  /** No connection: the sale is kept on the device and sent when it comes back. */
  async function keepOffline(): Promise<Invoice> {
    if (!user || !('pharmacy' in user)) throw new ApiError(0, 'Network error')
    const made = makeOfflineSale({
      lines,
      totals,
      payment: { method, ...payment },
      clientId,
      cashier: { id: user.id, name: user.name },
      shiftNumber: current?.shift?.number ?? 0,
      label,
      prescription,
    })
    await outbox.enqueue(OFFLINE_SALE, made.payload, clientId)
    takeFromTill(soldBase(lines))
    toast.success(t('payment.keptOffline'))
    return made.invoice
  }

  const pay = useMutation({
    // Runs without a connection too: that is when the sale is kept on the device.
    networkMode: 'always',
    mutationFn: async () => {
      // Credit needs the customer's debt from the server, so it is never kept offline; a payer neither.
      const needsServer = needsCredit || payerId !== null
      if (!online && !needsServer) return keepOffline()
      try {
        return await createSale({
          lines: lines.map((line) => ({
            productId: line.productId,
            unitIndex: line.unitIndex,
            quantity: line.quantity,
          })),
          discount: totals.discount,
          customerId: customer?.id ?? null,
          payment: { method, ...payment },
          overLimitApproved: approved,
          clientId,
          ...(prescription ? { prescription } : {}),
          ...(payerPart > 0 ? { payerId, payerMember: payerMember.trim() } : {}),
        })
      } catch (failure) {
        if (failure instanceof ApiError && failure.status === 0 && !needsServer)
          return keepOffline()
        throw failure
      }
    },
    onSuccess: async (invoice) => {
      const refresh = Promise.all([
        queryClient.invalidateQueries({ queryKey: productQueries.all }),
        queryClient.invalidateQueries({ queryKey: invoiceQueries.all }),
        queryClient.invalidateQueries({ queryKey: shiftQueries.all }),
      ])
      // Offline, a refetch waits for the connection: the receipt must not wait with it.
      if (!invoice.offline) await refresh
      // The menu shows the prescriptions page once there is one.
      if (invoice.prescription) void queryClient.invalidateQueries({ queryKey: sessionQueries.all })
      if (rxImage && invoice.prescription && !invoice.offline) {
        // The sale is saved either way; a photo that fails can be added from the invoice.
        await uploadPrescriptionImage(invoice.prescription.id, rxImage).catch(() =>
          toast.error(t('payment.rx.imageFailed')),
        )
      }
      clear(label)
      if (send && invoice.customer?.phone) {
        window.open(whatsappLink(invoice.customer.phone, invoice.number), '_blank', 'noopener')
      }
      onPaid(invoice, { print: autoPrint })
    },
    onError: (failure) => {
      const errors = failure instanceof ApiError ? failure.fieldErrors : {}
      const codes = Object.entries(errors).map(([field, list]) => `${field}:${list[0]}`)
      if (failure instanceof ApiError && failure.status === 0)
        return setError(t('payment.offlineCredit'))
      setError(
        codes.some((code) => code.endsWith(':stock'))
          ? t('payment.stock')
          : codes.some((code) => code.startsWith('prescription'))
            ? t('payment.rx.required')
            : codes.some((code) => code.startsWith('discount:'))
              ? t('payment.discountOver')
              : codes.some((code) => code === 'payment.credit:overLimit')
                ? t('payment.overLimit', { amount: formatMoney(over) })
                : codes.some((code) => code === 'customerId:noCredit')
                  ? t('payment.noCredit', { name: customer?.name ?? '' })
                  : t('payment.failed'),
      )
    },
  })

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('payment.title')}
      description={`${label} · ${t('payment.subtitle', { count: lines.length })}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('payment.back')}
          </Button>
          <Button disabled={blocked || pay.isPending} onClick={() => pay.mutate()}>
            {t('payment.confirm')} ↵
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="flex items-baseline justify-between rounded-md bg-surface-200 px-3 py-2">
          <span>{payerPart > 0 ? t('payment.payer.patientDue') : t('payment.due')}</span>
          <span className="tabular font-display text-display">{formatMoney(total)} ₪</span>
        </p>

        {payers.length > 0 && (
          <fieldset className="flex flex-col gap-3 rounded-md border border-border p-3">
            <legend className="px-1 text-small font-semibold">{t('payment.payer.title')}</legend>
            <Field label={t('payment.payer.who')}>
              {(field) => (
                <select
                  {...field}
                  value={payerId ?? ''}
                  onChange={(event) =>
                    choosePayer(event.target.value ? Number(event.target.value) : null)
                  }
                  className="h-10 rounded-lg border border-border bg-surface-100 px-3 text-body"
                >
                  <option value="">{t('payment.payer.none')}</option>
                  {payers.map((item) => (
                    <option key={item.id} value={item.id}>
                      {t('payment.payer.option', { name: item.name, coverage: item.coverage })}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            {payerId !== null && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field
                  label={t('payment.payer.amount')}
                  error={payerInvalid ? t('payment.payer.invalid') : undefined}
                >
                  {(field) => (
                    <Input
                      {...field}
                      value={payerAmount}
                      onChange={(event) => {
                        setPayerAmount(event.target.value)
                        const next = Math.min(
                          Math.max(Number(event.target.value) || 0, 0),
                          saleTotal,
                        )
                        setReceived(String(roundMoney(saleTotal - next)))
                      }}
                      inputMode="decimal"
                      className="tabular"
                    />
                  )}
                </Field>
                <Field label={t('payment.payer.member')} optional>
                  {(field) => (
                    <Input
                      {...field}
                      value={payerMember}
                      onChange={(event) => setPayerMember(event.target.value)}
                      maxLength={40}
                      dir="ltr"
                      className="text-start"
                    />
                  )}
                </Field>
              </div>
            )}
          </fieldset>
        )}
        {!online && payerId !== null && (
          <p className="text-small text-warning">{t('payment.payer.offline')}</p>
        )}

        {rxLines.length > 0 && (
          <fieldset className="flex flex-col gap-3 rounded-md border border-info/40 bg-info-soft/40 p-3">
            <legend className="px-1 text-small font-semibold text-info">
              {t('payment.rx.title')}
            </legend>
            <p className="text-small text-ink-muted">
              {t('payment.rx.items', { names: rxLines.map((line) => line.name).join('، ') })}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label={t('payment.rx.doctor')} optional={!rxMissing}>
                {(field) => (
                  <Input
                    {...field}
                    value={rx.doctor}
                    onChange={(event) => setRx({ ...rx, doctor: event.target.value })}
                    maxLength={80}
                  />
                )}
              </Field>
              <Field label={t('payment.rx.patient')} optional={!rxMissing}>
                {(field) => (
                  <Input
                    {...field}
                    value={rx.patient}
                    onChange={(event) => setRx({ ...rx, patient: event.target.value })}
                    maxLength={80}
                  />
                )}
              </Field>
              <Field label={t('payment.rx.phone')} optional>
                {(field) => (
                  <Input
                    {...field}
                    value={rx.patientPhone}
                    onChange={(event) => setRx({ ...rx, patientPhone: event.target.value })}
                    inputMode="tel"
                    dir="ltr"
                    className="text-start"
                  />
                )}
              </Field>
              <Field label={t('payment.rx.note')} optional>
                {(field) => (
                  <Input
                    {...field}
                    value={rx.note}
                    onChange={(event) => setRx({ ...rx, note: event.target.value })}
                    maxLength={200}
                  />
                )}
              </Field>
            </div>
            {online ? (
              <label className="flex flex-col gap-1 text-small">
                <span className="font-semibold">{t('payment.rx.image')}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  onChange={(event) => setRxImage(event.target.files?.[0] ?? null)}
                  className="text-small file:me-2 file:rounded-md file:border file:border-border file:bg-surface-100 file:px-2 file:py-1"
                />
              </label>
            ) : (
              <p className="text-small text-ink-muted">{t('payment.rx.imageOffline')}</p>
            )}
            {rxMissing && <p className="text-small text-warning">{t('payment.rx.required')}</p>}
            {rxPartial && <p className="text-small text-warning">{t('payment.rx.both')}</p>}
          </fieldset>
        )}

        <Segmented<SalePaymentMethod>
          label={t('payment.title')}
          value={method}
          onChange={(next) => {
            setMethod(next)
            setError(null)
          }}
          options={SALE_PAYMENT_METHODS.map((item) => ({
            value: item,
            label: t(`payment.methods.${item}`),
          }))}
        />

        {method === 'cash' && (
          <>
            {currencies.length > 0 && (
              <Segmented<'ILS' | ForeignCurrency>
                label={t('payment.currency.label')}
                value={currency}
                onChange={(next) => {
                  setCurrency(next)
                  const nextRate = next === 'USD' ? rates?.usd : next === 'JOD' ? rates?.jod : null
                  setForeignAmount(nextRate ? String(Math.ceil(total / nextRate)) : '')
                }}
                options={(['ILS', ...currencies] as const).map((code) => ({
                  value: code,
                  label: t(`payment.currency.${code}`),
                }))}
              />
            )}
            {currency !== 'ILS' && rate ? (
              <>
                <Field
                  label={t('payment.currency.received', {
                    currency: t(`payment.currency.${currency}`),
                  })}
                  hint={t('payment.currency.rate', {
                    currency: t(`payment.currency.${currency}`),
                    rate: formatMoney(rate),
                  })}
                >
                  {(field) => (
                    <Input
                      {...field}
                      value={foreignAmount}
                      onChange={(event) => setForeignAmount(event.target.value)}
                      inputMode="decimal"
                      className="tabular text-title"
                    />
                  )}
                </Field>
                <p className="text-small text-ink-muted">
                  {t('payment.currency.worth', { amount: formatMoney(receivedValue) })}
                </p>
              </>
            ) : (
              <Field label={t('payment.received')}>
                {(field) => (
                  <Input
                    {...field}
                    value={received}
                    onChange={(event) => setReceived(event.target.value)}
                    inputMode="decimal"
                    className="tabular text-title"
                  />
                )}
              </Field>
            )}
            <span className="flex flex-wrap gap-2">
              {(currency === 'ILS' || !rate ? quickAmounts(total) : []).map((amount, index) => (
                <Button
                  key={amount}
                  size="sm"
                  variant="secondary"
                  onClick={() => setReceived(String(amount))}
                >
                  {index === 0
                    ? `${formatMoney(amount)} ${t('payment.exact')}`
                    : formatMoney(amount)}
                </Button>
              ))}
            </span>
            <p
              className={cn(
                'flex justify-between rounded-md px-3 py-2 font-semibold',
                receivedValue >= total
                  ? 'bg-success-soft text-success'
                  : 'bg-danger-soft text-danger',
              )}
            >
              <span>{receivedValue >= total ? t('payment.change') : t('payment.short')}</span>
              <span className="tabular">
                {formatMoney(Math.abs(roundMoney(receivedValue - total)))} ₪
              </span>
            </p>
          </>
        )}

        {method === 'bank' && <p className="text-small text-ink-muted">{t('payment.bankHint')}</p>}
        {(method === 'bank' || (method === 'mixed' && bankPart > 0)) && (
          <AccountPicker
            label={t('paymentAccounts.receivedOn')}
            value={accountId}
            onChange={setAccountId}
          />
        )}

        {method === 'mixed' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('payment.cash')}>
                {(field) => (
                  <Input
                    {...field}
                    value={mixedCash}
                    onChange={(event) => setMixedCash(event.target.value)}
                    inputMode="decimal"
                    className="tabular"
                  />
                )}
              </Field>
              <Field label={t('payment.bank')}>
                {(field) => (
                  <Input
                    {...field}
                    value={mixedBank}
                    onChange={(event) => setMixedBank(event.target.value)}
                    inputMode="decimal"
                    className="tabular"
                  />
                )}
              </Field>
            </div>
            {customer && creditPart > 0 && (
              <p className="flex justify-between text-small">
                <span>{t('payment.credit')}</span>
                <span className="tabular">{formatMoney(creditPart)} ₪</span>
              </p>
            )}
            <p
              className={cn(
                'text-small font-semibold',
                remaining === 0 ? 'text-success' : 'text-warning',
              )}
            >
              {remaining === 0
                ? t('payment.complete')
                : t('payment.remaining', { amount: formatMoney(remaining) })}
            </p>
          </div>
        )}

        {(method === 'credit' || (method === 'mixed' && creditPart > 0)) &&
          (customer && !customer.creditAllowed ? (
            <p className="rounded-md bg-warning-soft px-3 py-2 text-small text-warning">
              {t('payment.noCredit', { name: customer.name })}
            </p>
          ) : customer ? (
            <div className="flex flex-col gap-2 rounded-md border border-border p-3">
              <p className="font-semibold">{customer.name}</p>
              <dl className="grid grid-cols-3 gap-2 text-center">
                {(
                  [
                    ['debtNow', customer.debt],
                    ['debtAfter', debtAfter],
                    ['limit', customer.debtLimit],
                  ] as const
                ).map(([key, value]) => (
                  <div key={key} className="rounded bg-surface-200 p-2">
                    <dt className="text-caption text-ink-muted">{t(`payment.${key}`)}</dt>
                    <dd
                      className={cn(
                        'tabular font-semibold',
                        key === 'debtAfter' && over > 0 && 'text-danger',
                      )}
                    >
                      {formatMoney(value)} ₪
                    </dd>
                  </div>
                ))}
              </dl>
              {over > 0 && (
                <>
                  <p className="text-small text-danger">
                    {t('payment.overLimit', { amount: formatMoney(over) })}
                  </p>
                  {isManager && (
                    <label className="flex items-center gap-2 text-small">
                      <input
                        type="checkbox"
                        checked={approved}
                        onChange={(event) => setApproved(event.target.checked)}
                        className="size-4 accent-brand"
                      />
                      {t('payment.approve')}
                    </label>
                  )}
                </>
              )}
            </div>
          ) : (
            <p className="rounded-md bg-warning-soft px-3 py-2 text-small text-warning">
              {t('payment.creditNeedsCustomer')}
            </p>
          ))}

        <div className="flex flex-col gap-1.5 text-small">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={autoPrint}
              onChange={(event) => setPrint(event.target.checked)}
              className="size-4 accent-brand"
            />
            {t('payment.autoPrint')}
          </label>
          {customer?.phone && (
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={send}
                onChange={(event) => setSend(event.target.checked)}
                className="size-4 accent-brand"
              />
              {t('payment.whatsapp')}
            </label>
          )}
        </div>

        {!online && needsCredit && !error && (
          <p className="text-small text-warning">{t('payment.offlineCredit')}</p>
        )}
        {error && (
          <p role="alert" className="text-small text-danger">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  )
}
