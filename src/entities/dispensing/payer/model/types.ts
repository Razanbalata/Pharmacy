/** Who pays part of a sale for the patient, and settles with the pharmacy later. */
export const PAYER_KINDS = ['insurance', 'company', 'ngo', 'other'] as const
export type PayerKind = (typeof PAYER_KINDS)[number]

export const PAYER_SETTLE_METHODS = ['bank', 'cheque', 'cash'] as const
export type PayerSettleMethod = (typeof PAYER_SETTLE_METHODS)[number]

/** What the till chooses from. */
export interface PayerOption {
  id: number
  name: string
  /** The share of a sale it usually covers, in percent. */
  coverage: number
}

export interface Payer extends PayerOption {
  kind: PayerKind
  phone: string | null
  note: string
  active: boolean
  /** What it owes the pharmacy now. */
  balance: number
  claims: number
}

export interface PayerInput {
  name: string
  kind: PayerKind
  coverage: number
  phone: string
  note: string
  active: boolean
}

/** A claim from a sale raises what is owed; a settlement or a return lowers it. */
export interface PayerStatementLine {
  id: number
  date: string
  kind: 'claim' | 'settlement' | 'return'
  reference: string
  invoiceId: number | null
  member: string | null
  method: PayerSettleMethod | null
  detail: string
  debit: number
  credit: number
  balance: number
}

export interface PayerStatement {
  payer: Payer
  /** Newest first. */
  lines: PayerStatementLine[]
  claimed: number
  settled: number
  returned: number
}

export interface PayerSettlementInput {
  amount: number
  method: PayerSettleMethod
  note: string
}
