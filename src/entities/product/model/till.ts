import { matchesSearch } from '@/shared/lib/arabic-search'
import { OFFLINE_PREFIX, readStored, writeStored } from '@/shared/lib/offline'
import type { ProductSummary, SaleUnit } from './types'

/** A product as the till keeps it on the device, to sell without a connection. */
export interface TillProduct extends ProductSummary {
  units: SaleUnit[]
  minStock: number
  /** Batches with stock, nearest expiry first. Quantities in the first unit. */
  batches: { code: string; expiry: string; quantity: number }[]
}

export interface TillCatalog {
  products: TillProduct[]
  /** When the server made this copy. */
  at: string
}

const KEY = `${OFFLINE_PREFIX}till`

export function readTill(): TillCatalog | undefined {
  return readStored<TillCatalog>(KEY)
}

export function saveTill(catalog: TillCatalog): void {
  writeStored(KEY, catalog)
}

/** The search on the till without a connection: name, Arabic name, active ingredient, or the barcode. */
export function searchTill(products: TillProduct[], query: string, limit = 8): TillProduct[] {
  const code = query.trim()
  const exact = products.filter((product) => product.barcode !== null && product.barcode === code)
  if (exact.length > 0) return exact
  return products
    .filter((product) =>
      matchesSearch(
        [
          product.name,
          product.nameAr ?? '',
          product.ingredient?.name ?? '',
          product.barcode ?? '',
        ].join(' '),
        query,
      ),
    )
    .slice(0, limit)
}

/** Takes what an offline sale sold off the kept copy, nearest expiry first, so the next search is right. */
export function takeFromTill(sold: { productId: number; base: number }[]): void {
  const catalog = readTill()
  if (!catalog) return
  const products = catalog.products.map((product) => {
    let left = sold
      .filter((line) => line.productId === product.id)
      .reduce((sum, line) => sum + line.base, 0)
    if (left <= 0) return product
    const batches = product.batches.map((batch) => {
      const take = Math.min(batch.quantity, left)
      left -= take
      return { ...batch, quantity: Math.round((batch.quantity - take) * 10000) / 10000 }
    })
    const quantity = batches.reduce((sum, batch) => sum + batch.quantity, 0)
    return { ...product, batches: batches.filter((batch) => batch.quantity > 0), quantity }
  })
  saveTill({ ...catalog, products })
}
