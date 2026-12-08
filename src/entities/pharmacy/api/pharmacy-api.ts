import { http } from '@/shared/api'
import { env } from '@/shared/config'
import type {
  OnboardingStatus,
  PharmacyProfile,
  PharmacyProfileInput,
  StartMethod,
} from '../model/types'

/**
 * The API sends the logo as a path ("/storage/..."). It lives on the API server, which can be on another
 * address than the app, so the path is resolved against the API address.
 */
export function withAbsoluteLogo(profile: PharmacyProfile): PharmacyProfile {
  if (!profile.logoUrl) return profile
  return { ...profile, logoUrl: new URL(profile.logoUrl, env.VITE_API_URL).toString() }
}

export async function getPharmacyProfile(): Promise<PharmacyProfile> {
  const response = await http.get<{ data: PharmacyProfile }>('/api/pharmacy')
  return withAbsoluteLogo(response.data)
}

export async function updatePharmacyProfile(input: PharmacyProfileInput): Promise<PharmacyProfile> {
  const response = await http.put<{ data: PharmacyProfile }>('/api/pharmacy', input)
  return withAbsoluteLogo(response.data)
}

/** Logo for receipts and invoices. Saved right away, apart from the settings form. */
export async function uploadPharmacyLogo(file: File): Promise<PharmacyProfile> {
  const body = new FormData()
  body.append('logo', file)
  const response = await http.post<{ data: PharmacyProfile }>('/api/pharmacy/logo', body)
  return withAbsoluteLogo(response.data)
}

export async function getCities(): Promise<string[]> {
  const response = await http.get<{ data: string[] }>('/api/cities')
  return response.data
}

export function chooseStartMethod(method: StartMethod): Promise<void> {
  return http.post<void>('/api/onboarding/start', { method })
}

export async function getOnboarding(): Promise<OnboardingStatus> {
  const response = await http.get<{ data: OnboardingStatus }>('/api/onboarding')
  return response.data
}

export function dismissOnboarding(): Promise<void> {
  return http.post<void>('/api/onboarding/dismiss')
}
