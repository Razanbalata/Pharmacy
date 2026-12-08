import { describe, expect, it } from 'vitest'
import { navigationFor } from './navigation'

const keys = (role: Parameters<typeof navigationFor>[0]) =>
  navigationFor(role).flatMap((group) => group.items.map((item) => item.key))

describe('navigationFor', () => {
  it('gives the manager every item', () => {
    expect(keys('manager')).toHaveLength(21)
  })

  it('drops the admin group for the pharmacist', () => {
    const groups = navigationFor('pharmacist').map((group) => group.title)
    expect(groups).not.toContain('admin')
    expect(keys('pharmacist')).not.toContain('shifts')
  })

  it('leaves the cashier selling, prescriptions, customers and products only', () => {
    expect(keys('cashier')).toEqual([
      'dashboard',
      'pos',
      'invoices',
      'returns',
      'prescriptions',
      'customers',
      'refills',
      'products',
    ])
  })
})
