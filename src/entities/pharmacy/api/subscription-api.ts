import { http } from '@/shared/api'
import type {
  OwnSubscriptionPayment,
  Subscription,
  SubscriptionPaymentInput,
} from '../model/subscription'

export async function getSubscription(): Promise<Subscription> {
  return (await http.get<{ data: Subscription }>('/api/subscription')).data
}

/** Sends the transfer details and the receipt photo; the platform confirms it by hand. */
export async function sendSubscriptionPayment(
  input: SubscriptionPaymentInput,
): Promise<OwnSubscriptionPayment> {
  const body = new FormData()
  body.append('plan', input.plan)
  body.append('method', input.method)
  body.append('receipt', input.receipt)
  return (await http.post<{ data: OwnSubscriptionPayment }>('/api/subscription/payments', body))
    .data
}
