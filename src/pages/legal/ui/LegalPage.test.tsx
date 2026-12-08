import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { i18n } from '@/shared/i18n'
import { renderApp } from '@test/render'

describe('LegalPage', () => {
  beforeEach(() => localStorage.setItem('mockRole', 'none'))

  it('shows the terms of use to a visitor', async () => {
    await renderApp('/terms')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'شروط الاستخدام' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /بياناتك ملكك/ })).toBeInTheDocument()
    expect(screen.getByText(/مش نصيحة طبية/)).toBeInTheDocument()
  })

  it('shows the privacy policy and says customer names stay out of the assistant', async () => {
    await renderApp('/privacy')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'سياسة الخصوصية' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/من غير أسماء زباين ولا أرقام جوالات/)).toBeInTheDocument()
  })

  it('moves from the terms to the privacy policy', async () => {
    const { router } = await renderApp('/terms')
    await userEvent.click(await screen.findByRole('link', { name: 'سياسة الخصوصية' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/privacy'), {
      timeout: 10_000,
    })
  })

  it('is linked from the landing page footer', async () => {
    const { router } = await renderApp('/welcome')
    await userEvent.click(await screen.findByRole('link', { name: 'شروط الاستخدام' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/terms'), { timeout: 10_000 })
  })

  it('opens in English too', async () => {
    await i18n.changeLanguage('en')
    await renderApp('/privacy')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Privacy policy' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/no customer names or phone numbers/)).toBeInTheDocument()
  })
})
