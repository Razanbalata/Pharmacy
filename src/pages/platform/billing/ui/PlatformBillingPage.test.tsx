import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { env } from '@/shared/config'
import { renderApp } from '@test/render'

async function row(name: string) {
  const table = await screen.findByRole('table', { name: 'المدفوعات' })
  return within((await within(table).findByRole('link', { name })).closest('tr')!)
}

describe('PlatformBillingPage', () => {
  beforeEach(() => localStorage.setItem('mockRole', 'platform'))

  it('shows the plans without prices yet, and saves a price', async () => {
    await renderApp('/platform/billing')
    expect(await screen.findByText(/الأسعار لسا ما تحددت/)).toBeInTheDocument()
    const price = screen.getByLabelText('أساسية: السعر بالشيكل / شهر')
    await userEvent.click(within(price.closest('form')!).getByRole('button', { name: 'حفظ السعر' }))
    expect(within(price.closest('form')!).getByText('اكتبي سعر أكبر من صفر')).toBeInTheDocument()
    await userEvent.type(price, '60')
    await userEvent.click(within(price.closest('form')!).getByRole('button', { name: 'حفظ السعر' }))
    expect(await screen.findByText('انحفظ سعر أساسية')).toBeInTheDocument()
  })

  it('saves where pharmacies transfer, and the pharmacy then sees it', async () => {
    await renderApp('/platform/billing')
    const details = await screen.findByLabelText('وين الصيدليات بتحول')
    await userEvent.type(details, 'بنك فلسطين، حساب 12345')
    await userEvent.click(screen.getByRole('button', { name: 'حفظ تفاصيل التحويل' }))
    expect(
      await screen.findByText('انحفظت تفاصيل التحويل، والصيدليات بتشوفها هلق'),
    ).toBeInTheDocument()

    localStorage.setItem('mockRole', 'manager')
    const subscription = (await (await fetch(`${env.VITE_API_URL}/api/subscription`)).json()) as {
      data: { transferDetails: string | null }
    }
    expect(subscription.data.transferDetails).toBe('بنك فلسطين، حساب 12345')
  })

  it('confirms a payment, and the pharmacy is on the paid plan', async () => {
    const { router } = await renderApp('/platform/billing')
    expect(await screen.findByText('2 بانتظار التأكيد')).toBeInTheDocument()
    const nour = await row('صيدلية النور')
    expect(nour.getByRole('link', { name: 'إيصال صيدلية النور' })).toHaveAttribute(
      'href',
      expect.stringContaining('data:image/svg+xml'),
    )
    await userEvent.click(nour.getByRole('button', { name: 'تأكيد وتفعيل: صيدلية النور' }))
    expect(await screen.findByText('انأكدت دفعة صيدلية النور وتفعل الاشتراك')).toBeInTheDocument()
    expect(await screen.findByText('1 بانتظار التأكيد')).toBeInTheDocument()
    expect((await row('صيدلية النور')).getByText('مؤكد')).toBeInTheDocument()

    await router.navigate('/platform/pharmacies/2')
    // Two months paid before, and this one.
    expect(await screen.findAllByText(/انأكدت دفعة احترافية، والاشتراك لحد/)).toHaveLength(3)
  })

  it('rejects a payment only with a reason', async () => {
    await renderApp('/platform/billing')
    await userEvent.click(
      (await row('صيدلية الحياة')).getByRole('button', { name: 'رفض: صيدلية الحياة' }),
    )
    const dialog = screen.getByRole('dialog', { name: 'رفض دفعة صيدلية الحياة' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'رفض' }))
    expect(within(dialog).getByText('اكتبي السبب')).toBeInTheDocument()
    await userEvent.type(within(dialog).getByLabelText(/سبب الرفض/), 'المبلغ ناقص')
    await userEvent.click(within(dialog).getByRole('button', { name: 'رفض' }))
    expect(await screen.findByText('انرفضت دفعة صيدلية الحياة')).toBeInTheDocument()
    expect(await (await row('صيدلية الحياة')).findByText('المبلغ ناقص')).toBeInTheDocument()
  })
})
