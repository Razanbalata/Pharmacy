import { queryOptions } from '@tanstack/react-query'
import { http } from '@/shared/api'
import type {
  NewRefillPlan,
  RefillDueList,
  RefillPlan,
  RefillPlanChange,
  RefillWindow,
} from '../model/types'

export function listDueRefills(within: RefillWindow): Promise<RefillDueList> {
  return http.get<RefillDueList>('/api/refills', { query: { within } })
}

export async function listCustomerRefills(customerId: number): Promise<RefillPlan[]> {
  return (await http.get<{ data: RefillPlan[] }>(`/api/customers/${customerId}/refills`)).data
}

export async function createRefillPlan(
  customerId: number,
  input: NewRefillPlan,
): Promise<RefillPlan> {
  return (
    await http.post<{ data: RefillPlan }>(`/api/customers/${customerId}/refills`, {
      ...input,
      nextDue: input.nextDue || null,
    })
  ).data
}

export async function updateRefillPlan(id: number, input: RefillPlanChange): Promise<RefillPlan> {
  return (await http.put<{ data: RefillPlan }>(`/api/refills/${id}`, input)).data
}

/** The reminder went out; the list shows it until the next sale of the medicine. */
export async function markRefillReminded(id: number): Promise<RefillPlan> {
  return (await http.post<{ data: RefillPlan }>(`/api/refills/${id}/reminded`)).data
}

export const refillQueries = {
  all: ['refills'] as const,
  due: (within: RefillWindow) =>
    queryOptions({
      queryKey: [...refillQueries.all, 'due', within],
      queryFn: () => listDueRefills(within),
    }),
  customer: (customerId: number) =>
    queryOptions({
      queryKey: [...refillQueries.all, 'customer', customerId],
      queryFn: () => listCustomerRefills(customerId),
    }),
}
