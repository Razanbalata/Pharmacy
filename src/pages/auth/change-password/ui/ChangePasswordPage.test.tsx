import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { requirePasswordChange } from '@test/mock-db'
import { renderApp } from '@test/render'

describe('ChangePasswordPage', () => {
  beforeEach(() => localStorage.setItem('mockRole', 'cashier'))

  it('stops a new member on a temporary password until they choose their own', async () => {
    requirePasswordChange('cashier')
    const { router } = await renderApp('/sales/invoices')
    expect(await screen.findByRole('heading', { name: 'اختاري كلمة مرورك' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/change-password')

    await userEvent.type(screen.getByLabelText('كلمة المرور الجديدة'), 'Lyan2026x')
    await userEvent.type(screen.getByLabelText('أعيديها'), 'Lyan2027x')
    await userEvent.click(screen.getByRole('button', { name: 'حفظ والدخول' }))
    expect(await screen.findByText('كلمتين المرور مش متطابقتين')).toBeInTheDocument()

    await userEvent.clear(screen.getByLabelText('أعيديها'))
    await userEvent.type(screen.getByLabelText('أعيديها'), 'Lyan2026x')
    await userEvent.click(screen.getByRole('button', { name: 'حفظ والدخول' }))
    expect(await screen.findByText('انحفظت كلمة مرورك')).toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe('/sales/pos'))
  })

  it('sends anyone who already chose a password on to their screens', async () => {
    const { router } = await renderApp('/change-password')
    await waitFor(() => expect(router.state.location.pathname).toBe('/sales/pos'))
  })
})
