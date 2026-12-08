import { http, HttpResponse } from 'msw'
import type { PharmacyProfileInput, StartMethod } from '@/entities/pharmacy'
import { apiUrl } from '../api-url'
import { db } from '../db'

const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const LOGO_MAX_BYTES = 1024 * 1024

export const pharmacyHandlers = [
  http.get(apiUrl('/api/pharmacy'), () => HttpResponse.json({ data: db.profile })),

  http.put(apiUrl('/api/pharmacy'), async ({ request }) => {
    const input = (await request.json()) as PharmacyProfileInput
    db.profile = { ...db.profile, ...input }
    return HttpResponse.json({ data: db.profile })
  }),

  http.post(apiUrl('/api/pharmacy/logo'), async ({ request }) => {
    const entry = (await request.formData()).get('logo')
    // Not instanceof File: in tests the File class of the page and of fetch can differ.
    const file = entry !== null && typeof entry === 'object' ? entry : null
    const problem = !file
      ? 'required'
      : !LOGO_TYPES.includes(file.type)
        ? 'logoType'
        : file.size > LOGO_MAX_BYTES
          ? 'logoSize'
          : null
    if (problem || !file)
      return HttpResponse.json(
        { message: 'The given data was invalid.', errors: { logo: [problem ?? 'required'] } },
        { status: 422 },
      )
    const bytes = new Uint8Array(await file.arrayBuffer())
    let binary = ''
    for (const byte of bytes) binary += String.fromCharCode(byte)
    db.profile = { ...db.profile, logoUrl: `data:${file.type};base64,${btoa(binary)}` }
    return HttpResponse.json({ data: db.profile })
  }),

  http.get(apiUrl('/api/cities'), () => HttpResponse.json({ data: db.cities })),

  http.get(apiUrl('/api/subscription'), () =>
    HttpResponse.json({
      data: {
        plan: 'trial',
        planEndsAt: '2026-12-12',
        plans: (['basic', 'pro', 'yearly'] as const).map((key) => ({
          key,
          price: db.planPrices[key],
          per: key === 'yearly' ? 'year' : 'month',
        })),
        transferDetails: db.transferDetails,
        payments: ownPayments(),
      },
    }),
  ),

  http.post(apiUrl('/api/subscription/payments'), async ({ request }) => {
    const form = await request.formData()
    const plan = String(form.get('plan')) as 'basic' | 'pro' | 'yearly'
    const invalid = (field: string, code: string) =>
      HttpResponse.json(
        { message: 'The given data was invalid.', errors: { [field]: [code] } },
        { status: 422 },
      )
    if (!form.get('receipt')) return invalid('receipt', 'required')
    if (db.planPrices[plan] === null) return invalid('plan', 'noPrice')
    if (ownPayments().some((payment) => payment.status === 'pending'))
      return invalid('plan', 'pendingExists')
    const payment = {
      id: Math.max(0, ...db.subscriptionPayments.map((item) => item.id)) + 1,
      date: new Date().toISOString(),
      pharmacy: { id: db.profile.id, name: db.profile.name },
      plan,
      amount: db.planPrices[plan],
      method: String(form.get('method')),
      receiptUrl: null,
      status: 'pending' as const,
      rejectionReason: null,
    }
    db.subscriptionPayments.push(payment)
    const { pharmacy: _pharmacy, ...own } = payment
    return HttpResponse.json({ data: own }, { status: 201 })
  }),
]

/** The payments of the signed-in pharmacy, newest first, without the pharmacy on each. */
function ownPayments() {
  return db.subscriptionPayments
    .filter((payment) => payment.pharmacy.id === db.profile.id)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(({ pharmacy: _pharmacy, ...payment }) => ({
      ...payment,
      number: `SUB-${String(payment.id).padStart(5, '0')}`,
      confirmedAt: db.paymentPeriods[payment.id]?.confirmedAt ?? null,
      paidUntil: db.paymentPeriods[payment.id]?.paidUntil ?? null,
    }))
}

/** The getting-started checklist. */
export const onboardingHandlers = [
  http.post(apiUrl('/api/onboarding/start'), async ({ request }) => {
    const body = (await request.json()) as { method: StartMethod }
    // Sample data counts as products imported, so the checklist moves on.
    if (body.method === 'sample') {
      const step = db.onboarding.steps.find((item) => item.key === 'products')
      if (step) step.done = true
    }
    return new HttpResponse(null, { status: 204 })
  }),

  http.get(apiUrl('/api/onboarding'), () => HttpResponse.json({ data: db.onboarding })),

  http.post(apiUrl('/api/onboarding/dismiss'), () => {
    db.onboarding.dismissed = true
    return new HttpResponse(null, { status: 204 })
  }),
]
