import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '@test/render'
import type { CurrentUser } from '@/entities/session'
import { Sidebar } from './Sidebar'

const base: CurrentUser = {
  id: 1,
  name: 'رزان',
  phone: '0599920307',
  role: 'manager',
  discountLimit: null,
  mustChangePassword: false,
  permissions: { sellOnCredit: true, seePurchasePrice: true, approveCounts: true },
  pharmacy: {
    id: 1,
    name: 'صيدلية الشفاء',
    plan: 'trial',
    planEndsAt: '2999-01-01',
    onboardingDone: true,
  },
}

describe('Sidebar', () => {
  it('shows every group to the manager and marks the current page', () => {
    renderWithProviders(<Sidebar user={base} />, { route: '/products' })
    const nav = screen.getByRole('navigation', { name: 'القائمة الرئيسية' })
    expect(within(nav).getByRole('link', { name: 'الأصناف' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(nav).getByRole('link', { name: 'الإعدادات' })).toBeInTheDocument()
  })

  it('lights only the deeper item when one address sits under another', () => {
    renderWithProviders(<Sidebar user={base} />, { route: '/customers/refills' })
    const nav = screen.getByRole('navigation', { name: 'القائمة الرئيسية' })
    expect(within(nav).getByRole('link', { name: 'مواعيد الأدوية المزمنة' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(nav).getByRole('link', { name: 'الزبائن والديون' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('keeps the parent lit on its own records', () => {
    renderWithProviders(<Sidebar user={base} />, { route: '/customers/4' })
    const nav = screen.getByRole('navigation', { name: 'القائمة الرئيسية' })
    expect(within(nav).getByRole('link', { name: 'الزبائن والديون' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('hides admin and money from the cashier', () => {
    renderWithProviders(<Sidebar user={{ ...base, role: 'cashier' }} />)
    expect(screen.queryByRole('link', { name: 'الموظفون' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'التقارير' })).not.toBeInTheDocument()
    expect(screen.queryByText('المساعد الذكي')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'نقطة البيع' })).toBeInTheDocument()
  })

  it('shows the unread alert count from the server', async () => {
    renderWithProviders(<Sidebar user={base} />)
    expect(await screen.findByText('8')).toBeInTheDocument()
  })

  it('says when the free trial has ended', () => {
    renderWithProviders(
      <Sidebar user={{ ...base, pharmacy: { ...base.pharmacy, planEndsAt: '2000-01-01' } }} />,
    )
    expect(screen.getByText('انتهت التجربة المجانية')).toBeInTheDocument()
  })

  it('keeps prescriptions and insurers out of the menu until the pharmacy uses them', () => {
    const unused = {
      ...base,
      pharmacy: { ...base.pharmacy, uses: { prescriptions: false, payers: false } },
    }
    const { unmount } = renderWithProviders(<Sidebar user={unused} />, { route: '/' })
    const nav = screen.getByRole('navigation', { name: 'القائمة الرئيسية' })
    expect(within(nav).queryByRole('link', { name: 'الوصفات' })).not.toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: 'جهات التأمين' })).not.toBeInTheDocument()
    unmount()

    const using = {
      ...base,
      pharmacy: { ...base.pharmacy, uses: { prescriptions: true, payers: true } },
    }
    renderWithProviders(<Sidebar user={using} />, { route: '/' })
    const shown = screen.getByRole('navigation', { name: 'القائمة الرئيسية' })
    expect(within(shown).getByRole('link', { name: 'الوصفات' })).toBeInTheDocument()
    expect(within(shown).getByRole('link', { name: 'جهات التأمين' })).toBeInTheDocument()
  })
})
