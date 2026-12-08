import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { setRates } from '@test/mock-db'
import { renderApp } from '@test/render'

const cart = () => screen.getByRole('region', { name: 'الفاتورة الحالية' })

async function payForPanadol() {
  vi.spyOn(window, 'print').mockImplementation(() => {})
  const result = await renderApp('/sales/pos')
  const box = await screen.findByRole('searchbox', { name: /ابحثي بالاسم العربي/ })
  await userEvent.type(box, 'panadol')
  await userEvent.click(
    await screen.findByRole('button', { name: 'أضيفي Panadol Extra 24 Tablets' }),
  )
  await within(cart()).findByText('Panadol Extra 24 Tablets')
  await userEvent.keyboard('{F12}')
  return { ...result, dialog: await screen.findByRole('dialog', { name: 'الدفع' }) }
}

describe('Paying in dollars or dinars', () => {
  afterEach(() => vi.restoreAllMocks())

  it('takes dollars at the set rate, gives change in shekels, and the shift counts them apart', async () => {
    setRates({ usd: 3.7 })
    const { dialog, router } = await payForPanadol()
    await userEvent.click(within(dialog).getByRole('radio', { name: 'دولار' }))
    const dollars = within(dialog).getByLabelText('المستلم بالدولار')
    await userEvent.clear(dollars)
    await userEvent.type(dollars, '20')
    expect(within(dialog).getByText('سعر الدولار: 3.70 ₪')).toBeInTheDocument()
    expect(within(dialog).getByText('بيساوي 74.00 ₪، والباقي بيرجع بالشيكل')).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'تأكيد الدفع ↵' }))

    const receipt = await screen.findByRole('dialog', { name: 'الإيصال' })
    expect(within(receipt).getByText('استلمنا 20.00 USD')).toBeInTheDocument()
    expect(within(receipt).getByText('بسعر 3.70')).toBeInTheDocument()

    await router.navigate('/sales/shift')
    expect(await screen.findByText('مدفوع بالدولار أو الدينار')).toBeInTheDocument()
    expect(screen.getByText('وكمان بالدرج')).toBeInTheDocument()
    expect(screen.getByText('20.00 دولار')).toBeInTheDocument()
  })

  it('offers only shekels until a rate is set', async () => {
    const { dialog } = await payForPanadol()
    expect(within(dialog).queryByRole('radio', { name: 'دولار' })).not.toBeInTheDocument()
  })

  it('lets the manager set the rates in the settings', async () => {
    await renderApp('/settings')
    const usd = await screen.findByLabelText('سعر الدولار بالشيكل')
    await userEvent.type(usd, '0')
    await userEvent.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))
    expect(await screen.findByText('السعر لازم يكون أكبر من صفر، أو خليه فاضي')).toBeInTheDocument()
    await userEvent.clear(usd)
    await userEvent.type(usd, '3.65')
    await userEvent.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))
    expect(await screen.findByText('انحفظت الإعدادات')).toBeInTheDocument()
  })
})
