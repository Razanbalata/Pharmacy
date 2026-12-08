import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '@test/render'
import type { CurrentUser } from '@/entities/session'
import { PlanStatusBanner } from './PlanStatusBanner'

/** Tests run on 2026-11-24. */
function userWith(
  pharmacy: Partial<CurrentUser['pharmacy']>,
  role: CurrentUser['role'] = 'manager',
): CurrentUser {
  return {
    id: 1,
    name: 'رزان',
    phone: '0599920307',
    role,
    discountLimit: null,
    mustChangePassword: false,
    permissions: { sellOnCredit: true, seePurchasePrice: true, approveCounts: true },
    pharmacy: {
      id: 1,
      name: 'صيدلية الشفاء',
      plan: 'basic',
      planEndsAt: '2026-12-20',
      onboardingDone: true,
      status: 'active',
      graceDays: 3,
      ...pharmacy,
    },
  }
}

describe('PlanStatusBanner', () => {
  it('shows nothing while the plan runs', () => {
    const { container } = renderWithProviders(<PlanStatusBanner user={userWith({})} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('counts down the grace days and sends the manager to pay', () => {
    renderWithProviders(<PlanStatusBanner user={userWith({ planEndsAt: '2026-11-23' })} />)
    expect(screen.getByText('الاشتراك خلص، وباقي 2 يوم قبل ما يوقف البيع.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'ادفعي الاشتراك' })).toHaveAttribute(
      'href',
      '/settings#plan',
    )
  })

  it('says the last grace day is today', () => {
    renderWithProviders(<PlanStatusBanner user={userWith({ planEndsAt: '2026-11-21' })} />)
    expect(screen.getByText('الاشتراك خلص، واليوم آخر يوم للبيع.')).toBeInTheDocument()
  })

  it('tells staff the plan lapsed and leaves paying to the manager', () => {
    renderWithProviders(
      <PlanStatusBanner
        user={userWith({ planEndsAt: '2026-11-01', status: 'lapsed' }, 'cashier')}
      />,
    )
    expect(screen.getByText('الاشتراك منتهي.')).toBeInTheDocument()
    expect(screen.getByText(/المدير يجدّد الاشتراك/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'ادفعي الاشتراك' })).not.toBeInTheDocument()
  })

  it('says a suspended pharmacy keeps its data and offers no payment', () => {
    renderWithProviders(<PlanStatusBanner user={userWith({ status: 'suspended' })} />)
    expect(screen.getByText('حساب الصيدلية موقوف.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'ادفعي الاشتراك' })).not.toBeInTheDocument()
  })
})
