import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { env } from '@/shared/config'
import { renderWithProviders } from '@test/render'
import { server } from '@test/setup'
import { HelpButton } from './HelpButton'

function videos(data: Record<string, string>) {
  server.use(
    http.get(new URL('/api/help/videos', env.VITE_API_URL).href, () => HttpResponse.json({ data })),
  )
}

describe('HelpButton', () => {
  it('opens what the buttons on this screen do, with the steps and the video', async () => {
    videos({ '04.09': 'https://youtu.be/cash-sale' })
    renderWithProviders(<HelpButton />, { route: '/sales/pos' })

    await userEvent.click(screen.getByRole('button', { name: 'مساعدة: شو بيعمل كل زر' }))
    const here = screen.getByRole('region', { name: 'بهالشاشة' })
    const card = within(here).getByText('«الدفع»').closest('details') as HTMLElement
    expect(within(card).getByText('متى؟')).not.toBeVisible()
    await userEvent.click(within(card).getByText('«الدفع»'))

    expect(within(card).getByText('متى؟')).toBeVisible()
    expect(await within(card).findByRole('link', { name: 'شوفي الفيديو' })).toHaveAttribute(
      'href',
      'https://youtu.be/cash-sale',
    )
  })

  it('searches the whole guide, and says so when nothing matches', async () => {
    videos({})
    renderWithProviders(<HelpButton />, { route: '/' })
    await userEvent.click(screen.getByRole('button', { name: 'مساعدة: شو بيعمل كل زر' }))

    await userEvent.type(screen.getByRole('searchbox', { name: 'دوّري بالشروحات' }), 'مرتجع')
    const results = screen.getByRole('region', { name: 'نتائج البحث' })
    expect(within(results).getByText('«عمل مرتجع»')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'بهالشاشة' })).not.toBeInTheDocument()

    await userEvent.clear(screen.getByRole('searchbox', { name: 'دوّري بالشروحات' }))
    await userEvent.type(screen.getByRole('searchbox', { name: 'دوّري بالشروحات' }), 'زرافة')
    expect(screen.getByText(/ما لقينا شرح بهالكلمات/)).toBeInTheDocument()
  })

  it('plays the video shipped with the app inside the card', async () => {
    videos({})
    renderWithProviders(<HelpButton />, { route: '/sales/pos' })
    await userEvent.click(screen.getByRole('button', { name: 'مساعدة: شو بيعمل كل زر' }))
    const here = screen.getByRole('region', { name: 'بهالشاشة' })
    const card = within(here).getByText('«تطبيق بنكي»').closest('details') as HTMLElement
    await userEvent.click(within(card).getByText('«تطبيق بنكي»'))

    expect(within(card).queryByRole('link', { name: 'شوفي الفيديو' })).not.toBeInTheDocument()
    await userEvent.click(within(card).getByRole('button', { name: 'شوفي الفيديو' }))
    expect(within(card).getByLabelText('فيديو شرح الدفع بالتحويل')).toHaveAttribute(
      'src',
      '/help-videos/04.10.mp4',
    )
  })
})
