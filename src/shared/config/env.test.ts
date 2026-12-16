import { describe, expect, it } from 'vitest'
import { envSchema } from './env'

describe('the Laravel address', () => {
  it('is the address the app was opened from when left empty, so one server serves both', () => {
    expect(envSchema.parse({ VITE_API_URL: '' }).VITE_API_URL).toBe(window.location.origin)
  })

  it('keeps a full address for a separate server, and falls back to the local one', () => {
    expect(envSchema.parse({ VITE_API_URL: 'https://api.example.com' }).VITE_API_URL).toBe(
      'https://api.example.com',
    )
    expect(envSchema.parse({}).VITE_API_URL).toBe('http://localhost:8000')
    expect(() => envSchema.parse({ VITE_API_URL: 'not an address' })).toThrow(/url/i)
  })
})
