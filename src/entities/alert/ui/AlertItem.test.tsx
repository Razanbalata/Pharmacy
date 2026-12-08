import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '@test/render'
import type { Alert } from '../model/types'
import { AlertItem } from './AlertItem'

function planEnding(days: number): Alert {
  return {
    id: `planEnding-${days}`,
    kind: 'planEnding',
    params: { days, plan: 'basic' },
    group: 'system',
    severity: days < 0 ? 'danger' : 'warning',
    at: '2026-11-24T08:00:00+02:00',
    read: false,
    count: 1,
  } as Alert
}

describe('AlertItem', () => {
  it('warns a week before a paid plan ends and links to the plan', () => {
    renderWithProviders(<AlertItem alert={planEnding(5)} />)
    expect(screen.getByText('الاشتراك بيخلص بعد 5 يوم')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^الاشتراك: / })).toHaveAttribute('href', '/settings')
  })

  it('counts the days since a plan ended', () => {
    renderWithProviders(<AlertItem alert={planEnding(-2)} />)
    expect(screen.getByText('الاشتراك خلص من 2 يوم')).toBeInTheDocument()
  })
})
