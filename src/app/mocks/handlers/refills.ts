import { http, HttpResponse } from 'msw'
import type { NewRefillPlan, RefillPlan, RefillPlanChange } from '@/entities/dispensing/refill'
import { apiUrl } from '../api-url'
import { db } from '../db'

const DAY_MS = 86_400_000

function invalid(field: string, code: string) {
  return HttpResponse.json(
    { message: 'The given data was invalid.', errors: { [field]: [code] } },
    { status: 422 },
  )
}
const notFound = () => HttpResponse.json({ message: 'Not found.' }, { status: 404 })

function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)
}

function view(stored: (typeof db.refillPlans)[number]): RefillPlan {
  const customer = db.customers.find((item) => item.id === stored.customerId)
  const product = db.products.find((item) => item.id === stored.productId)
  return {
    id: stored.id,
    customer: {
      id: stored.customerId,
      name: customer?.name ?? '',
      phone: customer?.phone || null,
    },
    product: { id: stored.productId, name: product?.name ?? '' },
    everyDays: stored.everyDays,
    nextDue: stored.nextDue,
    daysLeft: Math.round(
      (Date.parse(`${stored.nextDue}T00:00:00Z`) - Date.parse(`${db.today}T00:00:00Z`)) / DAY_MS,
    ),
    lastFilledOn: stored.lastFilledOn,
    remindedAt: stored.remindedAt,
    active: stored.active,
    note: stored.note,
  }
}

/** A sale of a chronic medicine to its customer: the next date is counted from today. */
export function refillsAfterSale(customerId: number, productIds: number[]) {
  for (const plan of db.refillPlans) {
    if (plan.customerId === customerId && plan.active && productIds.includes(plan.productId)) {
      plan.lastFilledOn = db.today
      plan.nextDue = addDays(db.today, plan.everyDays)
      plan.remindedAt = null
    }
  }
}

export const refillHandlers = [
  http.get(apiUrl('/api/refills'), ({ request }) => {
    const within = Number(new URL(request.url).searchParams.get('within') ?? 7)
    const until = addDays(db.today, within)
    const data = db.refillPlans
      .filter((plan) => plan.active && plan.nextDue <= until)
      .sort((a, b) => a.nextDue.localeCompare(b.nextDue))
      .map(view)
    return HttpResponse.json({
      data,
      summary: {
        overdue: data.filter((plan) => plan.daysLeft < 0).length,
        today: data.filter((plan) => plan.daysLeft === 0).length,
        soon: data.filter((plan) => plan.daysLeft > 0).length,
      },
    })
  }),

  http.get(apiUrl('/api/customers/:id/refills'), ({ params }) => {
    const id = Number(params['id'])
    if (!db.customers.some((item) => item.id === id)) return notFound()
    return HttpResponse.json({
      data: db.refillPlans.filter((plan) => plan.customerId === id).map(view),
    })
  }),

  http.post(apiUrl('/api/customers/:id/refills'), async ({ params, request }) => {
    const customerId = Number(params['id'])
    if (!db.customers.some((item) => item.id === customerId)) return notFound()
    const input = (await request.json()) as NewRefillPlan & { nextDue: string | null }
    if (!db.products.some((item) => item.id === input.productId))
      return invalid('productId', 'invalid')
    if (!(input.everyDays >= 1 && input.everyDays <= 365)) return invalid('everyDays', 'range')
    if (
      db.refillPlans.some(
        (plan) => plan.customerId === customerId && plan.productId === input.productId,
      )
    )
      return invalid('productId', 'taken')
    const stored = {
      id: Math.max(0, ...db.refillPlans.map((plan) => plan.id)) + 1,
      customerId,
      productId: input.productId,
      everyDays: input.everyDays,
      nextDue: input.nextDue || addDays(db.today, input.everyDays),
      lastFilledOn: null,
      remindedAt: null,
      active: true,
      note: input.note,
    }
    db.refillPlans.push(stored)
    return HttpResponse.json({ data: view(stored) }, { status: 201 })
  }),

  http.put(apiUrl('/api/refills/:id'), async ({ params, request }) => {
    const stored = db.refillPlans.find((plan) => plan.id === Number(params['id']))
    if (!stored) return notFound()
    const input = (await request.json()) as RefillPlanChange
    if (!(input.everyDays >= 1 && input.everyDays <= 365)) return invalid('everyDays', 'range')
    Object.assign(stored, input)
    return HttpResponse.json({ data: view(stored) })
  }),

  http.post(apiUrl('/api/refills/:id/reminded'), ({ params }) => {
    const stored = db.refillPlans.find((plan) => plan.id === Number(params['id']))
    if (!stored) return notFound()
    stored.remindedAt = new Date().toISOString()
    return HttpResponse.json({ data: view(stored) })
  }),
]
