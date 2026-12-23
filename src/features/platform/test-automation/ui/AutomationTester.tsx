import { useMutation, useQuery } from '@tanstack/react-query'
import { Send } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { http } from '@/shared/api'
import { Button } from '@/shared/ui/button'
import { toast } from '@/shared/ui/toast'

interface Overview {
  events: string[]
  webhookSet: boolean
}

async function getOverview(): Promise<Overview> {
  const response = await http.get<{ data: Overview }>('/api/platform/automation/test')
  return response.data
}

async function sendEvent(event: string): Promise<Overview & { event: string }> {
  const response = await http.post<{ data: Overview & { event: string } }>(
    '/api/platform/automation/test',
    { event },
  )
  return response.data
}

/**
 * Sends one sample of each event to the automation, so every flow branch can be checked on Telegram.
 * The backup sends a real copy with a link that works.
 */
export function AutomationTester() {
  const { t } = useTranslation()
  // Event names come from the server; one it adds later shows by its code until it gets a label here.
  const label = (event: string): string =>
    t(`automationTest.events.${event}` as 'automationTest.events.password.code', {
      defaultValue: event,
    })
  const { data } = useQuery({ queryKey: ['platform', 'automation-test'], queryFn: getOverview })
  const send = useMutation({
    mutationFn: sendEvent,
    onSuccess: (sent) =>
      sent.webhookSet
        ? toast.success(t('automationTest.sent', { event: label(sent.event) }))
        : toast.error(t('automationTest.noWebhook')),
    onError: () => toast.error(t('validation.serverError')),
  })

  if (!data) {
    return null
  }

  return (
    <div className="flex flex-col gap-3">
      {!data.webhookSet && (
        <p className="rounded-md bg-warning-soft px-3 py-2 text-small text-warning">
          {t('automationTest.noWebhook')}
        </p>
      )}
      <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface-100">
        {data.events.map((event) => (
          <li key={event} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
            <span className="min-w-0 flex-1 text-small">{label(event)}</span>
            <span dir="ltr" className="text-caption text-ink-muted">
              {event}
            </span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={send.isPending}
              onClick={() => send.mutate(event)}
              aria-label={t('automationTest.sendOf', { event: label(event) })}
            >
              <Send aria-hidden className="size-4" />
              {t('automationTest.send')}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
