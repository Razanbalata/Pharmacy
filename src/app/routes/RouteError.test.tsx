import { render, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { env } from '@/shared/config'
import { server } from '@test/setup'
import { RouteError } from './RouteError'

function Broken(): never {
  throw new TypeError("Cannot read properties of undefined (reading 'name')")
}

function renderAt(path: string, Component: () => never) {
  const router = createMemoryRouter([{ path, Component, errorElement: <RouteError /> }], {
    initialEntries: [path],
  })
  render(<RouterProvider router={router} />)
}

function catchReports() {
  const reports: unknown[] = []
  server.use(
    http.post(new URL('/api/client-errors', env.VITE_API_URL).href, async ({ request }) => {
      reports.push(await request.json())
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return reports
}

describe('RouteError', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows a calm Arabic screen with a way out, and tells the owner once', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const reports = catchReports()
    renderAt('/sales/pos', Broken)

    expect(await screen.findByRole('heading', { name: 'صار خطأ بهالشاشة' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'حدّثي الصفحة' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'الرئيسية' })).toHaveAttribute('href', '/')
    await waitFor(() => expect(reports).toHaveLength(1))
    expect(reports[0]).toEqual({
      message: "TypeError: Cannot read properties of undefined (reading 'name')",
      screen: '/sales/pos',
    })
  })

  it('says the internet is off instead of reporting, when a screen could not load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const reports = catchReports()
    renderAt('/reports', () => {
      throw new TypeError('Failed to fetch dynamically imported module: /assets/ReportsPage.js')
    })

    expect(await screen.findByRole('heading', { name: 'ما قدرنا نفتح الشاشة' })).toBeInTheDocument()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(reports).toHaveLength(0)
  })
})
