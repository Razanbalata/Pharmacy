import { queryOptions, useQuery } from '@tanstack/react-query'
import { ApiError } from '@/shared/api'
import { OFFLINE_PREFIX, persisted, removeStored } from '@/shared/lib/offline'
import { getCurrentUser } from './session-api'

/** Signed out on the server: the copies kept for offline work go too. */
async function currentUserOrForget() {
  try {
    return await getCurrentUser()
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthenticated) removeStored(OFFLINE_PREFIX)
    throw error
  }
}

export const sessionQueries = {
  all: ['session'] as const,
  me: () =>
    queryOptions({
      queryKey: [...sessionQueries.all, 'me'],
      // Kept on the device, so the till still opens when the connection is down.
      ...persisted('me', currentUserOrForget),
      staleTime: 5 * 60_000,
    }),
}

/** The signed-in user, their role and their pharmacy. */
export function useCurrentUser() {
  return useQuery(sessionQueries.me())
}
