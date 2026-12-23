import { http, HttpResponse } from 'msw'
import { apiUrl } from '../api-url'

interface Copy {
  name: string
  bytes: number
  tables: number
  rows: number
  at: string
}

let copies: Copy[] = []

/** The nightly copies of the whole system, for the platform owner. */
const AUTOMATION_EVENTS = [
  'join_request.created',
  'activation.link',
  'password.code',
  'subscription.payment_sent',
  'subscription.payment_confirmed',
  'subscription.payment_rejected',
  'error.reported',
  'backup.ready',
  'digest.daily',
]

export const backupHandlers = [
  http.get(apiUrl('/api/platform/automation/test'), () =>
    HttpResponse.json({ data: { events: AUTOMATION_EVENTS, webhookSet: true } }),
  ),
  http.post(apiUrl('/api/platform/automation/test'), async ({ request }) => {
    const { event } = (await request.json()) as { event: string }
    return HttpResponse.json({ data: { event, events: AUTOMATION_EVENTS, webhookSet: true } })
  }),
  http.get(apiUrl('/api/platform/backups'), () =>
    HttpResponse.json({
      data: {
        latest: copies[0] ?? null,
        files: copies.slice(0, 3).map(({ name, bytes }) => ({ name, bytes })),
      },
    }),
  ),
  http.post(apiUrl('/api/platform/backups'), () => {
    const at = new Date()
    const stamp = at.toISOString().slice(0, 16).replace('T', '-').replace(':', '')
    const copy = {
      name: `pharmasmart-${stamp}.zip`,
      bytes: 1_258_291,
      tables: 63,
      rows: 18_420,
      at: at.toISOString(),
    }
    copies = [copy, ...copies]
    return HttpResponse.json(
      { data: { ...copy, url: `/api/backups/${copy.name}?signature=mock` } },
      { status: 201 },
    )
  }),
  http.post(apiUrl('/api/platform/backups/:name/link'), ({ params }) =>
    copies.some((copy) => copy.name === params.name)
      ? HttpResponse.json({ data: { url: `/api/backups/${String(params.name)}?signature=mock` } })
      : new HttpResponse(null, { status: 404 }),
  ),
]
