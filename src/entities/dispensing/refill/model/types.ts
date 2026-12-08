/** How far ahead the due list looks, in days. */
export const REFILL_WINDOWS = [3, 7, 14, 30] as const
export type RefillWindow = (typeof REFILL_WINDOWS)[number]

/** A customer's chronic medicine: every how many days they come back, and when next. */
export interface RefillPlan {
  id: number
  customer: { id: number; name: string; phone: string | null }
  product: { id: number; name: string }
  everyDays: number
  nextDue: string
  /** Negative when overdue, 0 on the day. */
  daysLeft: number
  lastFilledOn: string | null
  /** When a reminder last went out; cleared by the next sale of it. */
  remindedAt: string | null
  active: boolean
  note: string
}

export interface RefillDueList {
  data: RefillPlan[]
  summary: { overdue: number; today: number; soon: number }
}

export interface NewRefillPlan {
  productId: number
  everyDays: number
  nextDue: string
  note: string
}

export interface RefillPlanChange {
  everyDays: number
  nextDue: string
  active: boolean
  note: string
}
