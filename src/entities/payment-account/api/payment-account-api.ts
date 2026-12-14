import { queryOptions } from '@tanstack/react-query'
import { http } from '@/shared/api'
import type { PaymentAccount, PaymentAccountInput } from '../model/types'

/** The active accounts, for the pickers and the receipt. Every role reads them. */
export async function listPaymentAccountOptions(): Promise<PaymentAccount[]> {
  return (await http.get<{ data: PaymentAccount[] }>('/api/payment-accounts/options')).data
}

/** Every account, switched off ones included. The manager only. */
export async function listPaymentAccounts(): Promise<PaymentAccount[]> {
  return (await http.get<{ data: PaymentAccount[] }>('/api/payment-accounts')).data
}

export async function createPaymentAccount(input: PaymentAccountInput): Promise<PaymentAccount> {
  return (await http.post<{ data: PaymentAccount }>('/api/payment-accounts', input)).data
}

export async function updatePaymentAccount(
  id: number,
  input: PaymentAccountInput,
): Promise<PaymentAccount> {
  return (await http.put<{ data: PaymentAccount }>(`/api/payment-accounts/${id}`, input)).data
}

export const paymentAccountQueries = {
  all: ['payment-accounts'] as const,
  options: () =>
    queryOptions({
      queryKey: [...paymentAccountQueries.all, 'options'],
      queryFn: listPaymentAccountOptions,
      staleTime: 5 * 60_000,
    }),
  list: () =>
    queryOptions({
      queryKey: [...paymentAccountQueries.all, 'list'],
      queryFn: listPaymentAccounts,
    }),
}
