import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@test/render'
import { onPlan } from '@test/plan'
import { server } from '@test/setup'
import { env } from '@/shared/config'

const chat = () =>
  screen.getByRole('region', { name: /طلبيات هالأسبوع|ليش|أكتر|الأصناف|محادثة جديدة|قارن|مين/ })

describe('AssistantPage', () => {
  it('shows the way to a bigger plan instead of the chat on the basic plan', async () => {
    onPlan('basic', { assistant: false, digest: false, staffLimit: 2 })
    await renderApp('/assistant')
    expect(
      await screen.findByRole('heading', { name: 'المساعد الذكي بالباقة الاحترافية' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'شوفي الباقات' })).toHaveAttribute(
      'href',
      '/settings#plan',
    )
    expect(screen.queryByRole('navigation', { name: 'المحادثات' })).not.toBeInTheDocument()
  })

  it('opens the latest conversation, its answers worked out from the data', async () => {
    await renderApp('/assistant')
    const list = await screen.findByRole('navigation', { name: 'المحادثات' })
    expect(await within(list).findByRole('button', { name: 'طلبيات هالأسبوع' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    const region = await screen.findByRole('region', { name: 'طلبيات هالأسبوع' })
    expect(await within(region).findByText(/في 5 أصناف تحت الحد الأدنى/)).toBeInTheDocument()
    expect(
      within(region).getByRole('cell', { name: 'Ventolin Inhaler 100mcg' }),
    ).toBeInTheDocument()
    expect(within(region).getByRole('link', { name: 'افتحي PO-0015' })).toHaveAttribute(
      'href',
      '/purchases/15',
    )
    expect(within(region).getByText(/صافي الربح هالشهر لحد اليوم 1,081.00 ₪/)).toBeInTheDocument()
  })

  it('answers a ready question in a new conversation, and lists it', async () => {
    await renderApp('/assistant')
    await screen.findByRole('region', { name: 'طلبيات هالأسبوع' })
    await userEvent.click(screen.getByRole('button', { name: '+ محادثة جديدة' }))
    const fresh = await screen.findByRole('region', { name: 'محادثة جديدة' })
    expect(within(fresh).getByText(/اسألي عن صيدليتك/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'مين أكتر زبون متأخر بالدفع؟' }))
    const answered = await screen.findByRole('region', { name: 'مين أكتر زبون متأخر بالدفع؟' })
    expect(await within(answered).findByText(/أكتر زبون متأخر أبو يوسف البطش/)).toBeInTheDocument()
    expect(within(answered).getByRole('link', { name: 'كشف حساب أبو يوسف البطش' })).toHaveAttribute(
      'href',
      '/customers/6',
    )
    expect(
      within(screen.getByRole('navigation', { name: 'المحادثات' })).getByRole('button', {
        name: 'مين أكتر زبون متأخر بالدفع؟',
      }),
    ).toBeInTheDocument()
  })

  it('answers a typed question, and says what it can do when it does not understand', async () => {
    await renderApp('/assistant')
    await screen.findByRole('region', { name: 'طلبيات هالأسبوع' })
    const box = screen.getByRole('textbox', { name: 'اكتبي سؤالك' })
    await userEvent.type(box, 'شو بينتهي الشهر الجاي؟{Enter}')
    expect(await within(chat()).findByText('دفعة وحدة بتنتهي الشهر الجاي:')).toBeInTheDocument()
    expect(
      within(chat()).getByRole('cell', { name: 'Augmentin 457mg/5ml Syrup' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(box).toHaveValue(''))

    await userEvent.type(box, 'كيف الطقس؟{Enter}')
    expect(await within(chat()).findByText(/ما فهمت السؤال منيح/)).toBeInTheDocument()
  })

  it('says how long to wait when the question limit is reached, not that it broke', async () => {
    server.use(
      http.post(new URL('/api/assistant/conversations/:id/messages', env.VITE_API_URL).href, () =>
        HttpResponse.json(
          { message: 'Too many questions today.', retryAfterMinutes: 45 },
          { status: 429 },
        ),
      ),
    )
    await renderApp('/assistant')
    await screen.findByRole('region', { name: 'طلبيات هالأسبوع' })
    await userEvent.type(
      screen.getByRole('textbox', { name: 'اكتبي سؤالك' }),
      'كم مبيعات اليوم؟{Enter}',
    )
    expect(await screen.findByText('وصلتِ حد الأسئلة. جربي بعد 45 دقيقة.')).toBeInTheDocument()
    expect(screen.queryByText('ما وصل الجواب. جربي كمان مرة.')).not.toBeInTheDocument()
  })

  it('opens the analysis with its points and their buttons', async () => {
    await renderApp('/assistant?view=analysis')
    const drawer = await screen.findByRole('dialog', { name: 'التحليل الذكي' })
    expect(await within(drawer).findByText('Ventolin Inhaler 100mcg قرب يخلص')).toBeInTheDocument()
    expect(within(drawer).getByRole('link', { name: 'افتحي تقرير الديون' })).toHaveAttribute(
      'href',
      '/reports?tab=debts',
    )
    expect(within(drawer).getByText(/المبيعات هالشهر لحد اليوم 16,172.00 ₪/)).toBeInTheDocument()
  })
})
