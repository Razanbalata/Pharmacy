import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { requirePrescriptions } from '@test/mock-db'
import { renderApp } from '@test/render'

const cart = () => screen.getByRole('region', { name: 'الفاتورة الحالية' })

async function augmentinAtTheTill() {
  vi.spyOn(window, 'print').mockImplementation(() => {})
  const result = await renderApp('/sales/pos')
  const box = await screen.findByRole('searchbox', { name: /ابحثي بالاسم العربي/ })
  await userEvent.type(box, 'augm')
  await userEvent.click(
    await screen.findByRole('button', { name: 'أضيفي Augmentin 625mg 14 Tablets' }),
  )
  await within(cart()).findByText('Augmentin 625mg 14 Tablets')
  await userEvent.keyboard('{F12}')
  const dialog = await screen.findByRole('dialog', { name: 'الدفع' })
  return { ...result, dialog }
}

describe('Prescriptions', () => {
  afterEach(() => vi.restoreAllMocks())

  it('writes the prescription down with the sale, and the log and invoice show it', async () => {
    const { router, dialog } = await augmentinAtTheTill()
    const rx = within(dialog).getByRole('group', { name: 'الوصفة الطبية' })
    expect(within(rx).getByText('بدها وصفة: Augmentin 625mg 14 Tablets')).toBeInTheDocument()

    await userEvent.type(within(rx).getByLabelText(/اسم الدكتور/), 'د. سامي حمد')
    const confirm = within(dialog).getByRole('button', { name: 'تأكيد الدفع ↵' })
    expect(confirm).toBeDisabled()
    expect(within(rx).getByText('اكتبي اسم الدكتور واسم المريض مع بعض.')).toBeInTheDocument()
    await userEvent.type(within(rx).getByLabelText(/اسم المريض/), 'أم محمد')
    await userEvent.type(within(rx).getByLabelText(/جوال المريض/), '0599123456')
    await userEvent.click(confirm)
    await screen.findByRole('dialog', { name: 'الإيصال' })

    await router.navigate('/sales/prescriptions')
    const table = await screen.findByRole('table', { name: 'الوصفات الطبية' })
    const row = within(await within(table).findByText('أم محمد'))
      .getByText('أم محمد')
      .closest('tr')!
    expect(within(row).getByText('د. سامي حمد')).toBeInTheDocument()
    expect(within(row).getByText('Augmentin 625mg 14 Tablets')).toBeInTheDocument()
    expect(within(row).getByText('بدون صورة')).toBeInTheDocument()

    await userEvent.type(screen.getByRole('searchbox', { name: /دوري باسم المريض/ }), 'غيره')
    expect(await screen.findByText('ما في وصفة بهالبحث')).toBeInTheDocument()

    await router.navigate('/sales/invoices/246')
    const card = await screen.findByRole('region', { name: 'الوصفة' })
    expect(within(card).getByText('أم محمد')).toBeInTheDocument()
    await userEvent.upload(
      within(card).getByLabelText('ضيفي صورة الوصفة'),
      new File(['rx'], 'rx.jpg', { type: 'image/jpeg' }),
    )
    expect(await screen.findByText('انحفظت صورة الوصفة')).toBeInTheDocument()
    const tab = { location: { href: '' }, close: vi.fn<() => void>() }
    vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window)
    URL.createObjectURL = vi.fn<(blob: Blob) => string>(() => 'blob:prescription')
    await userEvent.click(await within(card).findByRole('button', { name: 'فتح الصورة' }))
    await waitFor(() => expect(tab.location.href).toBe('blob:prescription'))
  })

  it('sells without a prescription when the pharmacy does not require one', async () => {
    const { dialog } = await augmentinAtTheTill()
    await userEvent.click(within(dialog).getByRole('button', { name: 'تأكيد الدفع ↵' }))
    expect(await screen.findByRole('dialog', { name: 'الإيصال' })).toBeInTheDocument()
  })

  it('will not sell without it when the pharmacy requires one', async () => {
    requirePrescriptions()
    const { dialog } = await augmentinAtTheTill()
    expect(
      within(dialog).getByText('الصيدلية بتطلب تسجيل الوصفة: اكتبي اسم الدكتور واسم المريض.'),
    ).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'تأكيد الدفع ↵' })).toBeDisabled()
  })

  it('shows nothing about prescriptions for medicines that do not need one', async () => {
    vi.spyOn(window, 'print').mockImplementation(() => {})
    await renderApp('/sales/pos')
    const box = await screen.findByRole('searchbox', { name: /ابحثي بالاسم العربي/ })
    await userEvent.type(box, 'panadol')
    await userEvent.click(
      await screen.findByRole('button', { name: 'أضيفي Panadol Extra 24 Tablets' }),
    )
    await userEvent.keyboard('{F12}')
    const dialog = await screen.findByRole('dialog', { name: 'الدفع' })
    expect(within(dialog).queryByRole('group', { name: 'الوصفة الطبية' })).not.toBeInTheDocument()
  })

  it('starts empty with a hint', async () => {
    await renderApp('/sales/prescriptions')
    expect(await screen.findByText('ما في وصفات بهالفترة')).toBeInTheDocument()
  })
})
