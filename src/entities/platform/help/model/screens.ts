import { matchPath } from 'react-router'
import { paths } from '@/shared/config'
import { helpSections } from './guide'
import type { HelpEntry } from './types'

/** Which entries explain each screen, most useful first. */
const SCREENS: [string, string[]][] = [
  [paths.dashboard, ['09.01', '09.02', '02.01', '02.02']],
  [paths.gettingStarted, ['03.08']],
  [paths.alerts, ['09.03', '03.03']],
  [
    paths.pos,
    [
      '04.02',
      '04.09',
      '04.10',
      '04.11',
      '04.12',
      '04.03',
      '04.04',
      '04.05',
      '04.06',
      '04.07',
      '04.08',
      '04.13',
      '04.14',
      '04.15',
      '04.16',
      '04.17',
      '04.18',
      '04.01',
      '04.19',
    ],
  ],
  [paths.shift, ['04.01', '04.19', '09.04']],
  [paths.invoiceDetail, ['05.04', '05.05', '05.06']],
  [paths.invoices, ['05.01', '05.02', '05.03', '05.04']],
  [paths.returns, ['05.07', '05.06']],
  [paths.prescriptions, ['05.08', '04.14']],
  [paths.refills, ['05.09', '05.10']],
  [paths.customerDetail, ['06.06', '06.07', '06.08', '06.09', '06.10', '06.11']],
  [paths.customers, ['06.01', '06.02', '06.03', '06.04', '06.05']],
  [paths.productNew, ['07.06', '07.07']],
  [paths.productImport, ['07.05']],
  [paths.productLabels, ['07.11']],
  [paths.productEdit, ['07.12', '07.07']],
  [paths.productDetail, ['07.08', '07.09', '07.10']],
  [paths.products, ['07.01', '07.02', '07.03', '07.04', '07.06', '07.05']],
  [paths.categories, ['07.13', '07.14']],
  [paths.ingredients, ['07.15']],
  [paths.stockCounts, ['08.01', '08.02']],
  [paths.stockDamage, ['08.03', '07.09']],
  [paths.movements, ['08.04']],
  [paths.purchaseNew, ['08.07', '08.08']],
  [paths.purchaseReceive, ['08.09']],
  [paths.purchaseDetail, ['08.08', '08.09']],
  [paths.purchases, ['08.05', '08.06', '08.07']],
  [paths.supplierDetail, ['08.11', '08.12', '08.13', '08.14']],
  [paths.suppliers, ['08.10']],
  [paths.shifts, ['09.04']],
  [paths.expenses, ['09.05']],
  [paths.payerDetail, ['09.06']],
  [paths.payers, ['09.06', '09.07']],
  [paths.reports, ['09.08', '09.09', '09.10', '09.11']],
  [paths.assistant, ['09.12']],
  [paths.activity, ['10.05']],
  [paths.staff, ['10.01', '10.02', '10.03', '10.04']],
  [
    paths.settings,
    ['10.06', '10.07', '10.14', '10.08', '10.09', '10.10', '10.11', '10.12', '10.13'],
  ],
]

/** The bar at the top is on every screen. */
const EVERYWHERE = ['03.01', '03.02', '03.03', '03.06']

const byId = new Map(helpSections.flatMap((section) => section.entries).map((e) => [e.id, e]))

function entries(ids: string[]): HelpEntry[] {
  return ids.flatMap((id) => byId.get(id) ?? [])
}

/** The entries for the screen at this address, and the ones for the bar on every screen. */
export function helpForPath(pathname: string): { screen: HelpEntry[]; everywhere: HelpEntry[] } {
  const found = SCREENS.find(([pattern]) => matchPath({ path: pattern, end: true }, pathname))
  return { screen: entries(found?.[1] ?? []), everywhere: entries(EVERYWHERE) }
}

/** Every entry whose words hold the search, Arabic letters matched loosely (أ إ آ ا، ة ه، ى ي). */
export function searchHelp(query: string): HelpEntry[] {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) {
    return []
  }
  return [...byId.values()].filter((entry) => {
    const text = normalize(
      [entry.name, entry.button, entry.summary, entry.when, ...entry.steps].join(' '),
    )
    return words.every((word) => text.includes(word))
  })
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
}
