import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '@test/render'

const cart = () => screen.getByRole('region', { name: 'الفاتورة الحالية' })

describe('Transfer accounts', () => {
  afterEach(() => vi.restoreAllMocks())

  it('lets the manager add a wallet in the settings and refuses the same one twice', async () => {
    await renderApp('/settings')
    const section = await screen.findByRole('region', { name: 'حسابات التحويل' })
    expect(await within(section).findByText('جوال باي')).toBeInTheDocument()

    await userEvent.click(within(section).getByRole('button', { name: 'أضف حساب' }))
    const drawer = await screen.findByRole('dialog', { name: 'حساب تحويل جديد' })
    await userEvent.type(within(drawer).getByLabelText('اسم الحساب'), 'بال باي')
    await userEvent.type(within(drawer).getByLabelText(/رقم الحساب/), '0569000111')
    await userEvent.click(within(drawer).getByRole('button', { name: 'احفظ الحساب' }))
    expect(await screen.findByText('انحفظ بال باي')).toBeInTheDocument()
    expect(await within(section).findByText('0569000111')).toBeInTheDocument()

    await userEvent.click(within(section).getByRole('button', { name: 'أضف حساب' }))
    const again = await screen.findByRole('dialog', { name: 'حساب تحويل جديد' })
    await userEvent.type(within(again).getByLabelText('اسم الحساب'), 'بال باي')
    await userEvent.type(within(again).getByLabelText(/رقم الحساب/), '0569000111')
    await userEvent.click(within(again).getByRole('button', { name: 'احفظ الحساب' }))
    expect(await within(again).findByText('في حساب بنفس الاسم والرقم')).toBeInTheDocument()
  })

  it('asks which account a transfer reached and prints it, with the accounts to pay on', async () => {
    vi.spyOn(window, 'print').mockImplementation(() => {})
    await renderApp('/sales/pos')
    const box = await screen.findByRole('searchbox', { name: /ابحثي بالاسم العربي/ })
    await userEvent.type(box, 'panadol')
    await userEvent.click(
      await screen.findByRole('button', { name: 'أضيفي Panadol Extra 24 Tablets' }),
    )
    await within(cart()).findByText('Panadol Extra 24 Tablets')
    await userEvent.keyboard('{F12}')
    const dialog = await screen.findByRole('dialog', { name: 'الدفع' })
    await userEvent.click(within(dialog).getByRole('radio', { name: 'تطبيق بنكي' }))
    expect(await within(dialog).findByLabelText('وصل التحويل على')).toHaveDisplayValue(
      'جوال باي · 0599100200',
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'تأكيد الدفع ↵' }))

    const receipt = await screen.findByRole('dialog', { name: 'الإيصال' })
    expect(within(receipt).getByText('للدفع بالتحويل')).toBeInTheDocument()
    expect(within(receipt).getAllByText(/جوال باي/).length).toBeGreaterThanOrEqual(2)
  })
})
