import { queryOptions } from '@tanstack/react-query'
import { http } from '@/shared/api'
import type { BackupInfo, BackupOverview } from '../model/types'

async function getBackups(): Promise<BackupOverview> {
  const response = await http.get<{ data: BackupOverview }>('/api/platform/backups')
  return response.data
}

/** A copy now; the link downloads it for the next hour. */
export async function createBackup(): Promise<BackupInfo & { url: string }> {
  const response = await http.post<{ data: BackupInfo & { url: string } }>('/api/platform/backups')
  return response.data
}

/** A link for the next hour to a copy still on the server. */
export async function backupLink(name: string): Promise<string> {
  const response = await http.post<{ data: { url: string } }>(
    `/api/platform/backups/${encodeURIComponent(name)}/link`,
  )
  return response.data.url
}

export const backupQueries = {
  all: ['platform', 'backups'] as const,
  overview: () => queryOptions({ queryKey: backupQueries.all, queryFn: getBackups }),
}
