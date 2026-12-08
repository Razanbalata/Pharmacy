import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { addPayer } from '@test/mock-db'
import { renderApp } from '@test/render'

const cart = () => screen.getByRole('region', { name: 'الفاتورة الحالية' })

describe('Insurers and payers', () => {
  afterEach(() => vi.restoreAllMocks())

  it('adds a payer, checks the share, and lists it', async () => {
    await renderApp('/finance/payers')
    expect(await screen.findByText('ما في جهات لسا')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '+ جهة جديدة' }))
    const drawer = await screen.findByRole('dialog', { name: 'جهة جديدة' })
    await userEvent.type(within(drawer).getByLabelText('اسم الجهة'), 'تأمين الثقة')
    await userEvent.type(within(drawer).getByLabelText(/النسبة اللي بتغطيها/), '120')
    await userEvent.click(within(drawer).getByRole('button', { name: 'حفظ' }))
    expect(within(drawer).getByText('النسبة بين 0 و 100')).toBeInTheDocument()

    const coverage = within(drawer).getByLabelText(/النسبة اللي بتغطيها/)
    await userEvent.clear(coverage)
    await userEvent.type(coverage, '80')
    await userEvent.click(within(drawer).getByRole('button', { name: 'حفظ' }))
    expect(await screen.findByText('انحفظت تأمين الثقة')).toBeInTheDocument()
    const table = await screen.findByRole('table', { name: 'جهات التأمين والجهات الدافعة' })
    expect(await within(table).findByRole('link', { name: 'تأمين الثقة' })).toBeInTheDocument()
    expect(within(table).getByText('80%')).toBeInTheDocument()
  })

  it('covers part of a sale at the till, and the payer then owes it and settles it', async () => {
    vi.spyOn(window, 'print').mockImplementation(() => {})
    const id = addPayer('تأمين الثقة', 80)
    const { router } = await renderApp('/sales/pos')
    const box = await screen.findByRole('searchbox', { name: /ابحثي بالاسم العربي/ })
    await userEvent.type(box, 'panadol')
    await userEvent.click(
      await screen.findByRole('button', { name: 'أضيفي Panadol Extra 24 Tablets' }),
    )
    await within(cart()).findByText('Panadol Extra 24 Tablets')
    await userEvent.keyboard('{F12}')
    const dialog = await screen.findByRole('dialog', { name: 'الدفع' })

    await userEvent.selectOptions(
      await within(dialog).findByLabelText('الجهة'),
      'تأمين الثقة · بتغطي 80٪',
    )
    const share = within(dialog).getByLabelText('على الجهة') as HTMLInputElement
    const sale = Number(share.value) / 0.8
    expect(within(dialog).getByText('على المريض')).toBeInTheDocument()
    await userEvent.type(within(dialog).getByLabelText(/رقم المريض عند الجهة/), 'M-7781')
    await userEvent.click(within(dialog).getByRole('button', { name: 'تأكيد الدفع ↵' }))

    const receipt = await screen.findByRole('dialog', { name: 'الإيصال' })
    expect(within(receipt).getByText('على تأمين الثقة · M-7781')).toBeInTheDocument()

    await router.navigate(`/finance/payers/${id}`)
    expect(await screen.findByRole('heading', { name: 'تأمين الثقة' })).toBeInTheDocument()
    expect(screen.getByText('مطالبة فاتورة')).toBeInTheDocument()
    expect(screen.getByText(/رقم المريض M-7781/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'تسجيل تسديد' }))
    const drawer = await screen.findByRole('dialog', { name: 'تسديد من تأمين الثقة' })
    const amount = within(drawer).getByLabelText('المبلغ')
    expect(Number((amount as HTMLInputElement).value)).toBeCloseTo(sale * 0.8, 2)
    await userEvent.click(within(drawer).getByRole('button', { name: 'سجّلي التسديد' }))
    expect(await screen.findByText(/برقم ST-0001/)).toBeInTheDocument()
    expect(await screen.findByText('تسديد')).toBeInTheDocument()
  })

  it('offers no payer at the till until one is added', async () => {
    await renderApp('/sales/pos')
    const box = await screen.findByRole('searchbox', { name: /ابحثي بالاسم العربي/ })
    await userEvent.type(box, 'panadol')
    await userEvent.click(
      await screen.findByRole('button', { name: 'أضيفي Panadol Extra 24 Tablets' }),
    )
    await userEvent.keyboard('{F12}')
    const dialog = await screen.findByRole('dialog', { name: 'الدفع' })
    expect(within(dialog).queryByLabelText('الجهة')).not.toBeInTheDocument()
  })
})
