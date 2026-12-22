import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderApp } from '@test/render'

describe('PlatformBackupsPage', () => {
  beforeEach(() => localStorage.setItem('mockRole', 'platform'))

  it('says when there is no copy yet, makes one now, and downloads it', async () => {
    await renderApp('/platform/backups')
    expect(await screen.findByText(/لسا ما انعملت ولا نسخة/)).toBeInTheDocument()
    expect(screen.getByText('لسا ما صارت')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'اعملي نسخة هلق' }))
    expect(await screen.findByText('انعملت النسخة. نزّليها من تحت.')).toBeInTheDocument()
    expect(await screen.findByText('شغّالة')).toBeInTheDocument()

    const latest = screen.getByRole('region', { name: 'آخر نسخة' })
    expect(within(latest).getByText('1.2 MB')).toBeInTheDocument()
    expect(within(latest).getByText('18,420')).toBeInTheDocument()

    const files = screen.getByRole('region', { name: 'النسخ اللي على السيرفر' })
    const download = within(files).getByRole('link', { name: 'نزّلي' })
    expect(download.getAttribute('href')).toMatch(
      /^\/api\/backups\/pharmasmart-.*\.zip\?signature=/,
    )
  })

  it('is in the platform menu', async () => {
    await renderApp('/platform/billing')
    await userEvent.click(await screen.findByRole('link', { name: 'النسخ الاحتياطي' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'النسخ الاحتياطي' }),
    ).toBeInTheDocument()
  })
})
