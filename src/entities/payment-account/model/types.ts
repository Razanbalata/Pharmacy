/** The pharmacy's own accounts that transfers go through: a wallet (Jawwal Pay, PalPay) or a bank account. */
export const PAYMENT_ACCOUNT_KINDS = ['wallet', 'bank'] as const
export type PaymentAccountKind = (typeof PAYMENT_ACCOUNT_KINDS)[number]

export interface PaymentAccount {
  id: number
  kind: PaymentAccountKind
  name: string
  /** Whose name the account is in. */
  holder: string
  /** The wallet's phone number, or the bank account number. */
  number: string
  note: string
  /** Printed on the receipt so customers know where to transfer. */
  onReceipt: boolean
  active: boolean
}

export type PaymentAccountInput = Omit<PaymentAccount, 'id'>

/** How a payment shows the account it used. */
export interface PaymentAccountBrief {
  id: number
  name: string
  number: string
}

/** The account's name with its number, as one line. */
export function accountLabel(account: Pick<PaymentAccountBrief, 'name' | 'number'>): string {
  return account.number ? `${account.name} · ${account.number}` : account.name
}
