import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { addRefillPlan } from '@test/mock-db'
import { renderApp } from '@test/render'

const cart = () => screen.getByRole('region', { name: 'الفاتورة الحالية' })

describe('Chronic medicines and refill reminders', () => {
  afterEach(() => vi.restoreAllMocks())

  it('adds a chronic medicine from the customer page', async () => {
    await renderApp('/customers/4')
    const section = await screen.findByRole('region', { name: 'أدوية مزمنة' })
    expect(within(section).getByText('ما في أدوية مزمنة مسجلة.')).toBeInTheDocument()
    await userEvent.click(within(section).getByRole('button', { name: '+ دوا مزمن' }))
    const drawer = await screen.findByRole('dialog', { name: 'دوا مزمن لـ هبة نصار' })
    await userEvent.click(within(drawer).getByRole('button', { name: 'حفظ' }))
    expect(within(drawer).getByRole('alert')).toHaveTextContent('اختاري الدوا')

    await userEvent.type(
      within(drawer).getByRole('combobox', { name: 'الدوا' }),
      'Glucophage{Enter}',
    )
    await userEvent.click(within(drawer).getByRole('button', { name: '28' }))
    await userEvent.click(within(drawer).getByRole('button', { name: 'حفظ' }))
    expect(await screen.findByText('انحفظ موعد Glucophage 500mg 50 Tablets')).toBeInTheDocument()
    expect(await within(section).findByText('Glucophage 500mg 50 Tablets')).toBeInTheDocument()
    expect(within(section).getByText(/كل 28 يوم · الجاي/)).toBeInTheDocument()
  })

  it('lists who is due, reminds on WhatsApp, and a sale moves the date on', async () => {
    vi.spyOn(window, 'print').mockImplementation(() => {})
    addRefillPlan(4, 8, '2026-11-22')
    addRefillPlan(5, 9, '2026-11-27')
    addRefillPlan(2, 9, '2027-01-30')
    const { router } = await renderApp('/customers/refills')

    const table = await screen.findByRole('table', { name: 'مواعيد الأدوية المزمنة' })
    const rows = await within(table).findAllByRole('row')
    expect(rows).toHaveLength(3)
    expect(within(rows[1]!).getByText('هبة نصار')).toBeInTheDocument()
    expect(within(rows[1]!).getByText('متأخر 2 يوم')).toBeInTheDocument()
    expect(within(rows[2]!).getByText('بعد 3 يوم')).toBeInTheDocument()
    expect(screen.getByText('1 متأخرين · 0 اليوم · 1 قريباً')).toBeInTheDocument()

    const remind = within(rows[1]!).getByRole('link', { name: 'تذكير هبة نصار على واتساب' })
    expect(remind.getAttribute('href')).toContain('https://wa.me/970599402219')
    expect(decodeURIComponent(remind.getAttribute('href') ?? '')).toContain(
      'صار وقت دواك Glucophage 500mg 50 Tablets',
    )
    await userEvent.click(remind)
    expect(await within(table).findByText('انبعت تذكير')).toBeInTheDocument()

    await router.navigate('/sales/pos')
    await userEvent.type(await screen.findByRole('searchbox', { name: 'الزبون' }), 'هبة')
    await userEvent.click(await screen.findByRole('button', { name: /هبة نصار/ }))
    const box = screen.getByRole('searchbox', { name: /ابحثي بالاسم العربي/ })
    await userEvent.type(box, 'glucophage')
    await userEvent.click(
      await screen.findByRole('button', { name: 'أضيفي Glucophage 500mg 50 Tablets' }),
    )
    await within(cart()).findByText('Glucophage 500mg 50 Tablets')
    await userEvent.keyboard('{F12}')
    const dialog = await screen.findByRole('dialog', { name: 'الدفع' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'تأكيد الدفع ↵' }))
    await screen.findByRole('dialog', { name: 'الإيصال' })

    await router.navigate('/customers/refills')
    // The list refetches on return; the sale counted the next date from today, a month away.
    expect(await screen.findByText('نادية الحلو')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('هبة نصار')).not.toBeInTheDocument())
  })

  it('shows an empty list with a hint', async () => {
    await renderApp('/customers/refills')
    expect(await screen.findByText('ما في حدا موعده قريب')).toBeInTheDocument()
  })
})
