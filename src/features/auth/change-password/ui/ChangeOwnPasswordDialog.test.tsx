import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderApp } from '@test/render'

async function openDialog() {
  await userEvent.click(await screen.findByRole('button', { name: 'قائمة المستخدم' }))
  await userEvent.click(await screen.findByRole('button', { name: 'تغيير كلمة المرور' }))
  return screen.findByRole('dialog', { name: 'تغيير كلمة المرور' })
}

async function fill(dialog: HTMLElement, current: string, next: string, again = next) {
  await userEvent.type(within(dialog).getByLabelText('كلمة المرور الحالية'), current)
  await userEvent.type(within(dialog).getByLabelText('كلمة المرور الجديدة'), next)
  await userEvent.type(within(dialog).getByLabelText('أعيديها'), again)
  await userEvent.click(within(dialog).getByRole('button', { name: 'حفظ كلمة المرور' }))
}

describe('ChangeOwnPasswordDialog', () => {
  beforeEach(() => localStorage.setItem('mockRole', 'manager'))

  it('changes the password from the user menu', async () => {
    await renderApp('/')
    const dialog = await openDialog()
    await fill(dialog, 'Pharma2026x', 'Gaza2026new')
    expect(await screen.findByText('انحفظت كلمة مرورك')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'تغيير كلمة المرور' })).not.toBeInTheDocument(),
    )
  })

  it('says so when the current password is wrong', async () => {
    await renderApp('/')
    const dialog = await openDialog()
    await fill(dialog, 'not-it-123', 'Gaza2026new')
    expect(await within(dialog).findByText('كلمة المرور الحالية غلط')).toBeInTheDocument()
  })

  it('checks the new password before sending', async () => {
    await renderApp('/')
    const dialog = await openDialog()
    await fill(dialog, 'Pharma2026x', 'short', 'other')
    expect(
      within(dialog).getByText('كلمة المرور لازم تكون 8 أحرف أو أكتر وفيها رقم'),
    ).toBeInTheDocument()
    expect(within(dialog).getByText('كلمتين المرور مش متطابقتين')).toBeInTheDocument()
  })

  it('refuses the same password again', async () => {
    await renderApp('/')
    const dialog = await openDialog()
    await fill(dialog, 'Pharma2026x', 'Pharma2026x')
    expect(within(dialog).getByText('اختاري كلمة مرور مختلفة عن الحالية')).toBeInTheDocument()
  })

  it('opens empty every time', async () => {
    await renderApp('/')
    let dialog = await openDialog()
    await userEvent.type(within(dialog).getByLabelText('كلمة المرور الحالية'), 'abc')
    await userEvent.click(within(dialog).getByRole('button', { name: 'إلغاء' }))
    dialog = await openDialog()
    expect(within(dialog).getByLabelText('كلمة المرور الحالية')).toHaveValue('')
  })

  it('is there for the platform owner too', async () => {
    localStorage.setItem('mockRole', 'platform')
    await renderApp('/platform/requests')
    await userEvent.click(await screen.findByRole('button', { name: 'تغيير كلمة المرور' }))
    expect(await screen.findByRole('dialog', { name: 'تغيير كلمة المرور' })).toBeInTheDocument()
  })
})
