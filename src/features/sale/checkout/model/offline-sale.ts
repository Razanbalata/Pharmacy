import { lineBase, type CartLine } from '@/entities/cart'
import type { Invoice, SaleInput } from '@/entities/invoice'
import { roundMoney } from '@/shared/lib/money'

/** What the outbox keeps for a sale made without a connection. */
export interface OfflineSalePayload {
  input: SaleInput
  /** Who made it: only their session sends it, so the invoice carries the right cashier. */
  userId: number
  label: string
  total: number
}

export const OFFLINE_SALE = 'sale.confirm'

interface Made {
  lines: CartLine[]
  totals: { subtotal: number; discount: number; total: number }
  payment: SaleInput['payment']
  clientId: string
  cashier: { id: number; name: string }
  shiftNumber: number
  label: string
  prescription?: SaleInput['prescription']
  now?: Date
}

/**
 * A sale paid at the till while offline: what to send later, with the prices and the time it was made,
 * and the receipt to print now. The receipt number (OFF-…) is temporary until the server gives the real one.
 */
export function makeOfflineSale(made: Made): { payload: OfflineSalePayload; invoice: Invoice } {
  const at = (made.now ?? new Date()).toISOString()
  const input: SaleInput = {
    lines: made.lines.map((line) => ({
      productId: line.productId,
      unitIndex: line.unitIndex,
      quantity: line.quantity,
      price: line.units[line.unitIndex]?.price ?? 0,
    })),
    discount: made.totals.discount,
    customerId: null,
    payment: made.payment,
    overLimitApproved: false,
    clientId: made.clientId,
    soldAt: at,
    ...(made.prescription ? { prescription: made.prescription } : {}),
  }
  const invoice: Invoice = {
    id: 0,
    number: `OFF-${made.clientId.slice(0, 6).toUpperCase()}`,
    at,
    shiftNumber: made.shiftNumber,
    customer: null,
    cashier: made.cashier.name,
    lines: made.lines.map((line) => {
      const price = line.units[line.unitIndex]?.price ?? 0
      return {
        productId: line.productId,
        name: line.name,
        batch: line.batch,
        unit: line.units[line.unitIndex]?.name ?? '',
        quantity: line.quantity,
        price,
        total: roundMoney(price * line.quantity),
        returned: 0,
      }
    }),
    subtotal: made.totals.subtotal,
    discount: made.totals.discount,
    total: made.totals.total,
    payment: {
      method: made.payment.method,
      cash: made.payment.cash,
      bank: made.payment.bank,
      credit: made.payment.credit,
      received: made.payment.received,
      change: roundMoney(Math.max(0, made.payment.received - made.payment.cash)),
      foreign:
        made.payment.currency && made.payment.foreign && made.payment.rate
          ? {
              currency: made.payment.currency,
              amount: made.payment.foreign,
              rate: made.payment.rate,
            }
          : null,
    },
    status: 'completed',
    profit: null,
    log: [],
    offline: true,
  }
  return {
    payload: { input, userId: made.cashier.id, label: made.label, total: made.totals.total },
    invoice,
  }
}

/** What each line takes off the shelf, in the first unit. */
export function soldBase(lines: CartLine[]) {
  return lines.map((line) => ({ productId: line.productId, base: lineBase(line) }))
}
