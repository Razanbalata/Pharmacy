import { queryOptions } from '@tanstack/react-query'
import { http } from '@/shared/api'
import type {
  Payer,
  PayerInput,
  PayerOption,
  PayerSettlementInput,
  PayerStatement,
} from '../model/types'

export async function listPayerOptions(): Promise<PayerOption[]> {
  return (await http.get<{ data: PayerOption[] }>('/api/payers/options')).data
}

export async function listPayers(): Promise<{
  data: Payer[]
  summary: { totalOwed: number; count: number }
}> {
  return http.get('/api/payers')
}

export async function createPayer(input: PayerInput): Promise<Payer> {
  return (await http.post<{ data: Payer }>('/api/payers', input)).data
}

export async function updatePayer(id: number, input: PayerInput): Promise<Payer> {
  return (await http.put<{ data: Payer }>(`/api/payers/${id}`, input)).data
}

export async function getPayerStatement(id: number): Promise<PayerStatement> {
  return (await http.get<{ data: PayerStatement }>(`/api/payers/${id}/statement`)).data
}

export async function settlePayer(
  id: number,
  input: PayerSettlementInput,
): Promise<{ reference: string; balance: number }> {
  return (
    await http.post<{ data: { reference: string; balance: number } }>(
      `/api/payers/${id}/settlements`,
      input,
    )
  ).data
}

export const payerQueries = {
  all: ['payers'] as const,
  options: () =>
    queryOptions({ queryKey: [...payerQueries.all, 'options'], queryFn: listPayerOptions }),
  list: () => queryOptions({ queryKey: [...payerQueries.all, 'list'], queryFn: listPayers }),
  statement: (id: number) =>
    queryOptions({
      queryKey: [...payerQueries.all, 'statement', id],
      queryFn: () => getPayerStatement(id),
    }),
}
