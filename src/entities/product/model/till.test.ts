import { afterEach, describe, expect, it } from 'vitest'
import { readTill, saveTill, searchTill, takeFromTill, type TillProduct } from './till'

const product = (id: number, name: string, extra: Partial<TillProduct> = {}): TillProduct => ({
  id,
  name,
  nameAr: null,
  ingredient: null,
  category: null,
  barcode: null,
  prescription: false,
  active: true,
  quantity: 5,
  unit: 'علبة',
  nearestExpiry: '2027-01-01',
  price: 10,
  status: 'ok',
  units: [{ name: 'علبة', perParent: null, price: 10, enabled: true }],
  minStock: 1,
  batches: [
    { code: 'A', expiry: '2027-01-01', quantity: 2 },
    { code: 'B', expiry: '2028-01-01', quantity: 3 },
  ],
  ...extra,
})

describe('till catalog on the device', () => {
  afterEach(() => localStorage.clear())

  it('finds by name in either language, by ingredient, and by the exact barcode', () => {
    const list = [
      product(1, 'Panadol Extra', { nameAr: 'بنادول اكسترا', barcode: '6281100030011' }),
      product(2, 'Adol', { ingredient: { id: 1, name: 'Paracetamol' } }),
    ]
    expect(searchTill(list, 'بنادول').map((item) => item.id)).toEqual([1])
    expect(searchTill(list, 'paracet').map((item) => item.id)).toEqual([2])
    expect(searchTill(list, '6281100030011').map((item) => item.id)).toEqual([1])
  })

  it('takes a sale off the kept copy, nearest expiry first', () => {
    saveTill({ products: [product(1, 'Panadol')], at: '2026-12-06T08:00:00Z' })
    takeFromTill([{ productId: 1, base: 3 }])
    const kept = readTill()?.products[0]
    expect(kept?.quantity).toBe(2)
    expect(kept?.batches).toEqual([{ code: 'B', expiry: '2028-01-01', quantity: 2 }])
  })
})
