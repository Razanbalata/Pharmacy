import { http, HttpResponse } from 'msw'
import type { PaymentAccountInput } from '@/entities/payment-account'
import { apiUrl } from '../api-url'
import { db } from '../db'
import { mockRole } from '../fixtures'

const forbidden = () => HttpResponse.json({ message: 'Forbidden.' }, { status: 403 })
const notFound = () => HttpResponse.json({ message: 'Not found.' }, { status: 404 })

function check(input: PaymentAccountInput, exceptId?: number) {
  const name = input.name.trim()
  const number = input.number.trim()
  const error = !name
    ? 'required'
    : db.paymentAccounts.some(
          (item) => item.id !== exceptId && item.name === name && item.number === number,
        )
      ? 'taken'
      : null
  return error
    ? HttpResponse.json(
        { message: 'The given data was invalid.', errors: { name: [error] } },
        { status: 422 },
      )
    : null
}

/** The pharmacy's transfer accounts: every role reads the active ones, the manager keeps them. */
export const paymentAccountHandlers = [
  http.get(apiUrl('/api/payment-accounts/options'), () =>
    HttpResponse.json({ data: db.paymentAccounts.filter((account) => account.active) }),
  ),
  http.get(apiUrl('/api/payment-accounts'), () => {
    if (mockRole() !== 'manager') return forbidden()
    return HttpResponse.json({ data: db.paymentAccounts })
  }),
  http.post(apiUrl('/api/payment-accounts'), async ({ request }) => {
    if (mockRole() !== 'manager') return forbidden()
    const input = (await request.json()) as PaymentAccountInput
    const problem = check(input)
    if (problem) return problem
    const account = {
      ...input,
      name: input.name.trim(),
      number: input.number.trim(),
      id: Math.max(0, ...db.paymentAccounts.map((item) => item.id)) + 1,
    }
    db.paymentAccounts.push(account)
    return HttpResponse.json({ data: account }, { status: 201 })
  }),
  http.put(apiUrl('/api/payment-accounts/:id'), async ({ request, params }) => {
    if (mockRole() !== 'manager') return forbidden()
    const id = Number(params.id)
    const index = db.paymentAccounts.findIndex((item) => item.id === id)
    if (index < 0) return notFound()
    const input = (await request.json()) as PaymentAccountInput
    const problem = check(input, id)
    if (problem) return problem
    const account = { ...input, name: input.name.trim(), number: input.number.trim(), id }
    db.paymentAccounts[index] = account
    return HttpResponse.json({ data: account })
  }),
]
