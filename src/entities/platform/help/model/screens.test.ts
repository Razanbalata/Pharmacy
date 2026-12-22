import { describe, expect, it } from 'vitest'
import { paths } from '@/shared/config'
import { helpSections } from './guide'
import { helpForPath, searchHelp } from './screens'

describe('help guide', () => {
  it('has unique ids, three steps and a when for every entry', () => {
    const entries = helpSections.flatMap((section) => section.entries)
    expect(new Set(entries.map((entry) => entry.id)).size).toBe(entries.length)
    for (const entry of entries) {
      expect(entry.steps).toHaveLength(3)
      expect(entry.when).not.toBe('')
    }
  })

  it('opens the sale screen on searching and paying', () => {
    const ids = helpForPath(paths.pos).screen.map((entry) => entry.id)
    expect(ids.slice(0, 3)).toEqual(['04.02', '04.09', '04.10'])
    expect(ids).toHaveLength(19)
  })

  it('tells an invoice page from the invoice list', () => {
    expect(helpForPath('/sales/invoices/42').screen[0]?.id).toBe('05.04')
    expect(helpForPath(paths.invoices).screen[0]?.id).toBe('05.01')
    expect(helpForPath('/products/7/edit').screen[0]?.id).toBe('07.12')
  })

  it('has an entry for every screen with buttons, and the top bar everywhere', () => {
    for (const path of [
      paths.settings,
      paths.staff,
      paths.reports,
      '/customers/3',
      '/suppliers/2',
    ]) {
      expect(helpForPath(path).screen.length).toBeGreaterThan(0)
    }
    expect(helpForPath('/nowhere')).toEqual({ screen: [], everywhere: expect.any(Array) })
    expect(helpForPath('/nowhere').everywhere.map((entry) => entry.id)).toContain('03.01')
  })

  it('finds entries by any of their words, with loose Arabic letters', () => {
    const transfer = searchHelp('تحويل').map((entry) => entry.id)
    expect(transfer).toEqual(expect.arrayContaining(['04.10', '10.14']))
    expect(searchHelp('الأدويه المزمنه').map((entry) => entry.id)).toContain('05.09')
    expect(searchHelp('   ')).toEqual([])
    expect(searchHelp('كلمة ما بتطلع بشي')).toEqual([])
  })
})
