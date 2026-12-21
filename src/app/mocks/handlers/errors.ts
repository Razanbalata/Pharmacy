import { http, HttpResponse } from 'msw'
import { apiUrl } from '../api-url'

/** A screen that broke is reported; the server sends it on Telegram. */
export const errorHandlers = [
  http.post(apiUrl('/api/client-errors'), () => new HttpResponse(null, { status: 204 })),
]
