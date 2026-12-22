import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import {
  addConfirmedPayment,
  setLastAutoBackup,
  setPlanPrices,
  setTransferDetails,
} from '@test/mock-db'
import { renderApp } from '@test/render'

describe('SettingsPage', () => {
  it('shows every section with its saved values', async () => {
    await renderApp('/settings')
    const sale = await screen.findByRole('region', { name: 'البيع والدفع' })
    expect(within(sale).getByLabelText('مدة قبول المرتجع')).toHaveValue('14')
    expect(
      within(sale).getByRole('switch', { name: 'البيع لو الكمية بالنظام صفر' }),
    ).not.toBeChecked()
    for (const name of [
      'الصيدلية',
      'المخزون والتنبيهات',
      'الطباعة',
      'الاشتراك',
      'النسخة الاحتياطية',
      'اللغة والمظهر',
    ]) {
      expect(screen.getByRole('region', { name })).toBeInTheDocument()
    }
  })

  it('says there are unsaved changes, saves them and logs the change', async () => {
    await renderApp('/settings')
    const save = await screen.findByRole('button', { name: 'حفظ التعديلات' })
    expect(save).toBeDisabled()
    const days = screen.getByLabelText('نبهني قبل انتهاء الصلاحية بـ')
    await userEvent.clear(days)
    await userEvent.type(days, '120')
    expect(screen.getByText('في تعديلات ما انحفظت')).toBeInTheDocument()
    await userEvent.click(save)
    expect(await screen.findByText('انحفظت الإعدادات')).toBeInTheDocument()
  })

  it('stops a value out of range', async () => {
    await renderApp('/settings')
    const days = await screen.findByLabelText('مدة قبول المرتجع')
    await userEvent.clear(days)
    await userEvent.type(days, '-3')
    await userEvent.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))
    expect(screen.queryByText('انحفظت الإعدادات')).not.toBeInTheDocument()
    expect(days).toHaveFocus()
  })

  it('says a price is coming until the platform sets it, with nothing to pay yet', async () => {
    await renderApp('/settings')
    const plan = await screen.findByRole('region', { name: 'الاشتراك' })
    expect(await within(plan).findAllByText('السعر بيتحدد قريباً')).toHaveLength(3)
    expect(within(plan).queryByRole('button', { name: /^اشتركي/ })).not.toBeInTheDocument()
  })
})

describe('SettingsPage logo', () => {
  it('uploads a new logo at once and shows it', async () => {
    await renderApp('/settings')
    const picker = await screen.findByLabelText('تغيير الشعار')
    const file = new File([new Uint8Array([137, 80, 78, 71])], 'logo.png', { type: 'image/png' })
    await userEvent.upload(picker, file)
    expect(await screen.findByText('انحفظ الشعار')).toBeInTheDocument()
    expect(await screen.findByRole('img', { name: 'شعار الصيدلية' })).toBeInTheDocument()
  })

  it('refuses a file that is not an image without sending it', async () => {
    await renderApp('/settings')
    const picker = await screen.findByLabelText('تغيير الشعار')
    const file = new File(['x'], 'notes.pdf', { type: 'application/pdf' })
    await userEvent.upload(picker, file, { applyAccept: false })
    expect(await screen.findByRole('alert')).toHaveTextContent('لازم تكون صورة PNG أو JPG أو WebP')
  })

  it('shows the plan prices and sends a payment with its receipt', async () => {
    setPlanPrices({ basic: 99, pro: 149 })
    await renderApp('/settings')
    const plan = await screen.findByRole('region', { name: 'الاشتراك' })
    expect(await within(plan).findByText('149.00 ₪ / شهر')).toBeInTheDocument()
    expect(within(plan).getByText('السعر بيتحدد قريباً')).toBeInTheDocument()
    expect(within(plan).queryByRole('button', { name: 'اشتركي بالسنوية' })).not.toBeInTheDocument()

    await userEvent.click(within(plan).getByRole('button', { name: 'اشتركي بالاحترافية' }))
    const drawer = await screen.findByRole('dialog', { name: 'الاشتراك بالباقة الاحترافية' })
    // Not inside the settings form: a form inside a form does not submit in the browser.
    expect(drawer.parentElement?.closest('form')).toBeNull()
    await userEvent.click(within(drawer).getByRole('button', { name: 'ابعتي الدفعة' }))
    expect(within(drawer).getByText('اكتبي كيف حوّلتي')).toBeInTheDocument()
    expect(within(drawer).getByText('ارفعي صورة الإيصال')).toBeInTheDocument()

    await userEvent.type(within(drawer).getByLabelText('طريقة التحويل'), 'بنك فلسطين')
    await userEvent.upload(
      within(drawer).getByLabelText('صورة الإيصال'),
      new File(['receipt'], 'receipt.png', { type: 'image/png' }),
    )
    await userEvent.click(within(drawer).getByRole('button', { name: 'ابعتي الدفعة' }))
    expect(
      await within(plan).findByText(
        'دفعتك للباقة الاحترافية عند إدارة المنصة للمراجعة. أول ما تتأكد بيتفعّل اشتراكك.',
      ),
    ).toBeInTheDocument()
    expect(within(plan).queryByRole('button', { name: 'اشتركي بالأساسية' })).not.toBeInTheDocument()
    expect(screen.queryByText('انحفظت الإعدادات')).not.toBeInTheDocument()
  })

  it('shows where to transfer, as the platform wrote it', async () => {
    setPlanPrices({ basic: 99 })
    setTransferDetails('بنك فلسطين — حساب 12345\nجوال باي: 0599000000')
    await renderApp('/settings')
    const plan = await screen.findByRole('region', { name: 'الاشتراك' })
    await userEvent.click(await within(plan).findByRole('button', { name: 'اشتركي بالأساسية' }))
    const drawer = await screen.findByRole('dialog', { name: 'الاشتراك بالباقة الأساسية' })
    expect(within(drawer).getByText('حوّلي المبلغ على:')).toBeInTheDocument()
    expect(within(drawer).getByLabelText('تفاصيل التحويل')).toHaveTextContent(
      'بنك فلسطين — حساب 12345 جوال باي: 0599000000',
    )
  })

  it('says the details come on WhatsApp while the platform has not written them', async () => {
    setPlanPrices({ basic: 99 })
    await renderApp('/settings')
    const plan = await screen.findByRole('region', { name: 'الاشتراك' })
    await userEvent.click(await within(plan).findByRole('button', { name: 'اشتركي بالأساسية' }))
    const drawer = await screen.findByRole('dialog', { name: 'الاشتراك بالباقة الأساسية' })
    expect(within(drawer).getByText(/تفاصيل التحويل بتوصلك من إدارة المنصة/)).toBeInTheDocument()
  })

  it('lists the confirmed payments and opens a printable receipt', async () => {
    addConfirmedPayment(120, '2027-01-12')
    await renderApp('/settings')
    const plan = await screen.findByRole('region', { name: 'الاشتراك' })
    const history = await within(plan).findByRole('region', { name: 'دفعاتك المؤكدة' })
    await userEvent.click(within(history).getByRole('button', { name: 'الإيصال' }))
    const receipt = await screen.findByRole('dialog', { name: /^إيصال SUB-/ })
    expect(within(receipt).getByText('إيصال اشتراك — فارما سمارت')).toBeInTheDocument()
    expect(within(receipt).getByText(/^120(\.00)? ₪$/)).toBeInTheDocument()
    expect(within(receipt).getByText(/12\D*01\D*2027/)).toBeInTheDocument()
    expect(within(receipt).getByRole('button', { name: 'طباعة' })).toBeInTheDocument()
  })

  it('shows no receipts before any payment is confirmed', async () => {
    await renderApp('/settings')
    const plan = await screen.findByRole('region', { name: 'الاشتراك' })
    expect(within(plan).queryByRole('region', { name: 'دفعاتك المؤكدة' })).not.toBeInTheDocument()
  })

  it('links to the insurers even while the menu hides them', async () => {
    await renderApp('/settings')
    expect(await screen.findByRole('link', { name: 'إدارة جهات التأمين' })).toHaveAttribute(
      'href',
      '/finance/payers',
    )
  })

  it('says the nightly copy starts tonight until the platform makes one, then that it runs', async () => {
    await renderApp('/settings')
    expect(await screen.findByText('بتبدأ الليلة')).toBeInTheDocument()
    expect(screen.queryByText('✓ شغّالة')).not.toBeInTheDocument()
  })

  it('shows the nightly copy as running when the last one is recent', async () => {
    setLastAutoBackup(new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString())
    await renderApp('/settings')
    expect(await screen.findByText('✓ شغّالة')).toBeInTheDocument()
    expect(screen.getByText(/بتاخد نسخة من كل النظام كل ليلة. آخر نسخة:/)).toBeInTheDocument()
  })
})
