import { http, HttpResponse } from 'msw'
import type { Payer, PayerInput, PayerSettlementInput } from '@/entities/dispensing/payer'
import { roundMoney } from '@/shared/lib/money'
import { apiUrl } from '../api-url'
import { db } from '../db'
import { mockRole } from '../fixtures'

function invalid(field: string, code: string) {
  return HttpResponse.json(
    { message: 'The given data was invalid.', errors: { [field]: [code] } },
    { status: 422 },
  )
}
const notFound = () => HttpResponse.json({ message: 'Not found.' }, { status: 404 })
const forbidden = () => HttpResponse.json({ message: 'Forbidden.' }, { status: 403 })

export function payerBalance(id: number): number {
  return roundMoney(
    db.payerEntries
      .filter((entry) => entry.payerId === id)
      .reduce((sum, entry) => sum + entry.debit - entry.credit, 0),
  )
}

/** A line on the payer's account; the sale and the return add theirs through here too. */
export function addPayerEntry(entry: {
  payerId: number
  kind: 'claim' | 'settlement' | 'return'
  reference: string
  invoiceId: number | null
  member: string | null
  method: PayerSettlementInput['method'] | null
  detail: string
  debit: number
  credit: number
}) {
  const id = Math.max(0, ...db.payerEntries.map((item) => item.id)) + 1
  db.payerEntries.push({
    ...entry,
    id,
    date: db.today,
    at: new Date().toISOString(),
    balance: roundMoney(payerBalance(entry.payerId) + entry.debit - entry.credit),
  })
}

function view(stored: (typeof db.payers)[number]): Payer {
  return {
    ...stored,
    balance: payerBalance(stored.id),
    claims: db.payerEntries.filter((entry) => entry.payerId === stored.id && entry.kind === 'claim')
      .length,
  }
}

function validate(input: PayerInput, exceptId?: number) {
  if (!input.name.trim()) return invalid('name', 'required')
  if (db.payers.some((item) => item.id !== exceptId && item.name === input.name.trim()))
    return invalid('name', 'taken')
  if (!(input.coverage >= 0 && input.coverage <= 100)) return invalid('coverage', 'range')
  return null
}

export const payerHandlers = [
  http.get(apiUrl('/api/payers/options'), () =>
    HttpResponse.json({
      data: db.payers
        .filter((item) => item.active)
        .map(({ id, name, coverage }) => ({ id, name, coverage })),
    }),
  ),

  http.get(apiUrl('/api/payers'), () => {
    if (mockRole() !== 'manager') return forbidden()
    const data = db.payers.map(view)
    return HttpResponse.json({
      data,
      summary: {
        totalOwed: roundMoney(data.reduce((sum, item) => sum + item.balance, 0)),
        count: data.length,
      },
    })
  }),

  http.post(apiUrl('/api/payers'), async ({ request }) => {
    if (mockRole() !== 'manager') return forbidden()
    const input = (await request.json()) as PayerInput
    const refused = validate(input)
    if (refused) return refused
    const stored = {
      id: Math.max(0, ...db.payers.map((item) => item.id)) + 1,
      name: input.name.trim(),
      kind: input.kind,
      coverage: input.coverage,
      phone: input.phone || null,
      note: input.note,
      active: input.active,
    }
    db.payers.push(stored)
    return HttpResponse.json({ data: view(stored) }, { status: 201 })
  }),

  http.put(apiUrl('/api/payers/:id'), async ({ params, request }) => {
    const stored = db.payers.find((item) => item.id === Number(params.id))
    if (!stored) return notFound()
    const input = (await request.json()) as PayerInput
    const refused = validate(input, stored.id)
    if (refused) return refused
    Object.assign(stored, { ...input, name: input.name.trim(), phone: input.phone || null })
    return HttpResponse.json({ data: view(stored) })
  }),

  http.get(apiUrl('/api/payers/:id/statement'), ({ params }) => {
    const stored = db.payers.find((item) => item.id === Number(params.id))
    if (!stored) return notFound()
    const entries = db.payerEntries.filter((entry) => entry.payerId === stored.id)
    const sum = (kind: string, key: 'debit' | 'credit') =>
      roundMoney(
        entries
          .filter((entry) => entry.kind === kind)
          .reduce((total, entry) => total + entry[key], 0),
      )
    return HttpResponse.json({
      data: {
        payer: view(stored),
        lines: [...entries].reverse().map(({ payerId: _payer, at: _at, ...line }) => line),
        claimed: sum('claim', 'debit'),
        settled: sum('settlement', 'credit'),
        returned: sum('return', 'credit'),
      },
    })
  }),

  http.post(apiUrl('/api/payers/:id/settlements'), async ({ params, request }) => {
    const stored = db.payers.find((item) => item.id === Number(params.id))
    if (!stored) return notFound()
    const input = (await request.json()) as PayerSettlementInput
    if (!(input.amount > 0)) return invalid('amount', 'positive')
    if (input.amount > payerBalance(stored.id) + 0.001) return invalid('amount', 'tooMuch')
    const count = db.payerEntries.filter((entry) => entry.kind === 'settlement').length
    const reference = `ST-${String(count + 1).padStart(4, '0')}`
    addPayerEntry({
      payerId: stored.id,
      kind: 'settlement',
      reference,
      invoiceId: null,
      member: null,
      method: input.method,
      detail: input.note,
      debit: 0,
      credit: input.amount,
    })
    return HttpResponse.json(
      { data: { reference, balance: payerBalance(stored.id) } },
      { status: 201 },
    )
  }),
]
