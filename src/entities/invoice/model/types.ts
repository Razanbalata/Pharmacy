export const SALE_PAYMENT_METHODS = ['cash', 'bank', 'credit', 'mixed'] as const
export type SalePaymentMethod = (typeof SALE_PAYMENT_METHODS)[number]

export const INVOICE_STATUSES = ['completed', 'partlyReturned', 'returned'] as const
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]

export interface InvoiceLine {
  productId: number
  name: string
  /** The batch it was sold from (nearest expiry first). */
  batch: string
  /** The unit it was sold in: box, strip, tablet. */
  unit: string
  quantity: number
  price: number
  total: number
  /** Already returned, in the same unit. */
  returned: number
}

export interface InvoicePayment {
  method: SalePaymentMethod
  cash: number
  bank: number
  credit: number
  /** The part an insurer or other payer covers; it settles with the pharmacy later. */
  payer?: number
  /** Cash handed over, for the change; in shekels even when paid in another currency. */
  received: number
  change: number
  /** Paid in dollars or dinars: how much, and the rate it was taken at. */
  foreign?: ForeignCash | null
  /** The pharmacy account the transfer went to. */
  account?: { id: number; name: string; number: string } | null
}

export type ForeignCurrency = 'USD' | 'JOD'

export interface ForeignCash {
  currency: ForeignCurrency
  amount: number
  /** Shekels for one unit. */
  rate: number
}

export interface Invoice {
  id: number
  number: string
  at: string
  shiftNumber: number
  customer: { id: number; name: string; phone: string } | null
  cashier: string
  lines: InvoiceLine[]
  subtotal: number
  discount: number
  total: number
  payment: InvoicePayment
  status: InvoiceStatus
  /** Null for staff who may not see purchase prices. */
  profit: number | null
  log: { at: string; text: string }[]
  /** Made on the till while the connection was down, and sent when it came back. */
  offline?: boolean
  /** The prescription the sale was made on, when one was written down. */
  prescription?: InvoicePrescription | null
  /** Who covered part of it, and the patient's member number with them. */
  payer?: { id: number; name: string; member: string | null } | null
}

/** Who wrote the prescription and for whom; the photo is fetched apart, for staff only. */
export interface InvoicePrescription {
  id: number
  doctor: string
  patient: string
  patientPhone: string | null
  note: string
  hasImage: boolean
}

export interface PrescriptionInput {
  doctor: string
  patient: string
  patientPhone: string
  note: string
}

export interface InvoiceSummary {
  id: number
  number: string
  at: string
  customer: string | null
  cashier: string
  lineCount: number
  method: SalePaymentMethod
  total: number
  status: InvoiceStatus
}

export const INVOICE_PERIODS = ['today', 'yesterday', 'week', 'month'] as const
export type InvoicePeriod = (typeof INVOICE_PERIODS)[number]

export interface InvoiceFilters {
  period: InvoicePeriod
  cashierId: number | null
  method: SalePaymentMethod | null
  status: InvoiceStatus | null
  search: string
  page: number
}

export interface InvoicePage {
  data: InvoiceSummary[]
  meta: { total: number; page: number; perPage: number }
  totals: { count: number; total: number; cash: number; bank: number; credit: number }
}

/** A line in the cart, as the server needs it: which unit (by its place in the product's list). */
export interface SaleLineInput {
  productId: number
  unitIndex: number
  quantity: number
  /** Only for a sale made offline: the unit price the till had then. */
  price?: number
}

export interface SaleInput {
  lines: SaleLineInput[]
  discount: number
  customerId: number | null
  payment: {
    method: SalePaymentMethod
    cash: number
    bank: number
    credit: number
    /** The payer's part; with it, payerId says who. */
    payer?: number
    received: number
    /** Cash handed over in dollars or dinars: the server works out the shekels from its rate. */
    currency?: ForeignCurrency
    foreign?: number
    /** Only for a sale made offline: the rate the till had then. */
    rate?: number
    /** The pharmacy account the transferred part went to. */
    accountId?: number | null
  }
  payerId?: number | null
  /** The patient's member or card number with the payer. */
  payerMember?: string
  /** The manager allowed going over the customer's debt limit. */
  overLimitApproved: boolean
  /** Made by the device for this sale: sent twice, the server saves it once. */
  clientId?: string
  /** Only for a sale made offline: when it really happened. */
  soldAt?: string
  /** For prescription-only medicines: the prescription the sale was made on. */
  prescription?: PrescriptionInput
}

/** A sale put aside to serve the next customer; it takes nothing from stock until paid. */
export interface HeldSale {
  id: number
  label: string
  at: string
  cashier: string
  customer: { id: number; name: string } | null
  discount: number
  lines: (SaleLineInput & { name: string })[]
  total: number
}

export interface HoldInput {
  label: string
  customerId: number | null
  discount: number
  lines: (SaleLineInput & { name: string })[]
  total: number
}
