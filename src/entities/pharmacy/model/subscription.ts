/** The plans a pharmacy can pay for; the trial is free. */
export type SubscriptionPlanKey = 'basic' | 'pro' | 'yearly'

export interface SubscriptionPlan {
  key: SubscriptionPlanKey
  /** Null until the platform sets it. */
  price: number | null
  per: 'month' | 'year'
}

/** A payment the manager sent: a transfer and a photo of its receipt, checked by the platform. */
export interface OwnSubscriptionPayment {
  id: number
  date: string
  plan: SubscriptionPlanKey
  amount: number | null
  method: string
  receiptUrl: string | null
  status: 'pending' | 'confirmed' | 'rejected'
  rejectionReason: string | null
  /** The receipt number the pharmacy can print once confirmed, e.g. SUB-00012. */
  number?: string
  confirmedAt?: string | null
  /** The last day the plan runs to after this payment. */
  paidUntil?: string | null
}

export interface Subscription {
  plan: 'trial' | SubscriptionPlanKey
  planEndsAt: string
  plans: SubscriptionPlan[]
  /** Where to send the money, as the platform owner wrote it. Null until she writes it. */
  transferDetails: string | null
  payments: OwnSubscriptionPayment[]
}

export interface SubscriptionPaymentInput {
  plan: SubscriptionPlanKey
  method: string
  receipt: File
}
