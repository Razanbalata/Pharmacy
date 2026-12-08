import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { http } from '@/shared/api'
import type { PrescriptionFilters, PrescriptionRecord } from '../model/types'

export async function listPrescriptions(
  filters: PrescriptionFilters,
): Promise<PrescriptionRecord[]> {
  const response = await http.get<{ data: PrescriptionRecord[] }>('/api/prescriptions', {
    query: { search: filters.search.trim() || undefined, days: filters.days },
  })
  return response.data
}

/** A photo (or PDF) of the paper. Replaces an earlier one. */
export async function uploadPrescriptionImage(id: number, file: File): Promise<PrescriptionRecord> {
  const body = new FormData()
  body.append('image', file)
  const response = await http.post<{ data: PrescriptionRecord }>(
    `/api/prescriptions/${id}/image`,
    body,
  )
  return response.data
}

/** The photo itself. It is served only to the pharmacy's signed-in staff, never as a public file. */
export function getPrescriptionImage(id: number): Promise<Blob> {
  return http.blob(`/api/prescriptions/${id}/image`)
}

export const prescriptionQueries = {
  all: ['prescriptions'] as const,
  list: (filters: PrescriptionFilters) =>
    queryOptions({
      queryKey: [...prescriptionQueries.all, 'list', filters],
      queryFn: () => listPrescriptions(filters),
      placeholderData: keepPreviousData,
    }),
}
