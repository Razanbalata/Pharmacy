import { queryOptions } from '@tanstack/react-query'
import { persisted } from '@/shared/lib/offline'
import { getCities, getOnboarding, getPharmacyProfile } from './pharmacy-api'
import { getSettings } from './settings-api'
import { getSubscription } from './subscription-api'

export const pharmacyQueries = {
  all: ['pharmacy'] as const,
  profile: () =>
    queryOptions({
      queryKey: [...pharmacyQueries.all, 'profile'],
      ...persisted('profile', getPharmacyProfile),
    }),
  cities: () =>
    queryOptions({ queryKey: ['cities'], queryFn: getCities, staleTime: Number.POSITIVE_INFINITY }),
  settings: () =>
    queryOptions({
      queryKey: [...pharmacyQueries.all, 'settings'],
      ...persisted('settings', getSettings),
    }),
  onboarding: () =>
    queryOptions({ queryKey: [...pharmacyQueries.all, 'onboarding'], queryFn: getOnboarding }),
  subscription: () =>
    queryOptions({ queryKey: [...pharmacyQueries.all, 'subscription'], queryFn: getSubscription }),
}
