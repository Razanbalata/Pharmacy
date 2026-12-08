import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { env } from '@/shared/config'
import type { OutboxEntry } from '@/shared/lib/offline'
import { server } from '@test/setup'
import { saleSender } from './sync'

const sales = new URL('/api/sales', env.VITE_API_URL).toString()

const entry = (userId: number): OutboxEntry => ({
  id: 'c1',
  type: 'sale.confirm',
  createdAt: '2026-12-06T08:00:00Z',
  attempts: 0,
  payload: {
    userId,
    input: {
      lines: [],
      discount: 0,
      customerId: null,
      payment: { method: 'cash', cash: 0, bank: 0, credit: 0, received: 0 },
      overLimitApproved: false,
    },
  },
})

describe('saleSender', () => {
  it("leaves another user's sale for them", async () => {
    expect(await saleSender(1)(entry(2))).toEqual({ ok: false, skip: true })
  })

  it('waits for the next try when the connection drops', async () => {
    server.use(http.post(sales, () => HttpResponse.error()))
    expect(await saleSender(1)(entry(1))).toMatchObject({ ok: false, retry: true })
  })

  it('marks a sale the server refuses, with the reason', async () => {
    server.use(
      http.post(sales, () =>
        HttpResponse.json(
          { message: 'invalid', errors: { 'lines.0.quantity': ['stock'] } },
          { status: 422 },
        ),
      ),
    )
    expect(await saleSender(1)(entry(1))).toEqual({
      ok: false,
      retry: false,
      reason: 'lines.0.quantity:stock',
    })
  })
})
