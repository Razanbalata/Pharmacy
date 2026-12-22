import { queryOptions, useQuery } from '@tanstack/react-query'
import { http } from '@/shared/api'
import type { HelpVideos } from '../model/types'

async function getHelpVideos(): Promise<HelpVideos> {
  const response = await http.get<{ data: HelpVideos }>('/api/help/videos')
  return response.data
}

/** The platform owner sets links; an empty value removes one. */
export async function setHelpVideos(videos: Record<string, string>): Promise<HelpVideos> {
  const response = await http.put<{ data: HelpVideos }>('/api/platform/help/videos', { videos })
  return response.data
}

export const helpQueries = {
  all: ['help'] as const,
  videos: () =>
    queryOptions({
      queryKey: [...helpQueries.all, 'videos'],
      queryFn: getHelpVideos,
      staleTime: 30 * 60_000,
    }),
}

export function useHelpVideos(enabled = true) {
  return useQuery({ ...helpQueries.videos(), enabled })
}
