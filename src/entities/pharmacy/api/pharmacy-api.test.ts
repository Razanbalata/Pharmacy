import { describe, expect, it } from 'vitest'
import { env } from '@/shared/config'
import type { PharmacyProfile } from '../model/types'
import { withAbsoluteLogo } from './pharmacy-api'

const profile = { id: 1, logoUrl: '/storage/pharmacy_logos/a.png' } as PharmacyProfile

describe('withAbsoluteLogo', () => {
  it('resolves the logo path against the API address', () => {
    expect(withAbsoluteLogo(profile).logoUrl).toBe(
      new URL('/storage/pharmacy_logos/a.png', env.VITE_API_URL).toString(),
    )
  })

  it('keeps a missing logo missing', () => {
    expect(withAbsoluteLogo({ ...profile, logoUrl: null }).logoUrl).toBeNull()
  })

  it('leaves an absolute address as it is', () => {
    expect(withAbsoluteLogo({ ...profile, logoUrl: 'https://cdn.example.com/a.png' }).logoUrl).toBe(
      'https://cdn.example.com/a.png',
    )
  })
})
