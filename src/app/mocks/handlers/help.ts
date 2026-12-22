import { http, HttpResponse } from 'msw'
import { apiUrl } from '../api-url'

let videos: Record<string, string> = {}

/** Video links for the help panel, set by the platform owner. */
export const helpHandlers = [
  http.get(apiUrl('/api/help/videos'), () => HttpResponse.json({ data: videos })),
  http.put(apiUrl('/api/platform/help/videos'), async ({ request }) => {
    const body = (await request.json()) as { videos: Record<string, string> }
    const next = { ...videos }
    for (const [id, url] of Object.entries(body.videos)) {
      if (url) {
        next[id] = url
      } else {
        delete next[id]
      }
    }
    videos = next
    return HttpResponse.json({ data: videos })
  }),
]
