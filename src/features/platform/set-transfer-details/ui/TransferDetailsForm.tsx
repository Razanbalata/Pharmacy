import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { setTransferDetails, subscriptionQueries } from '@/entities/platform/subscription'
import { Button } from '@/shared/ui/button'
import { Field, Textarea } from '@/shared/ui/field'
import { toast } from '@/shared/ui/toast'

const MAX_LENGTH = 1000

/** Where pharmacies send the money. Every pharmacy sees it when it pays for a plan. */
export function TransferDetailsForm({ details }: { details: string | null }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [text, setText] = useState(details ?? '')
  const [error, setError] = useState<string | undefined>()
  const save = useMutation({
    mutationFn: () => setTransferDetails(text.trim()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: subscriptionQueries.all })
      toast.success(t('billing.transferSaved'))
    },
    onError: () => toast.error(t('validation.serverError')),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    if (text.trim().length > MAX_LENGTH) setError(t('billing.transferTooLong'))
    else {
      setError(undefined)
      save.mutate()
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <Field label={t('billing.transferLabel')} hint={t('billing.transferHint')} error={error}>
        {(field) => (
          <Textarea
            {...field}
            rows={4}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t('billing.transferPlaceholder')}
          />
        )}
      </Field>
      <Button
        type="submit"
        size="sm"
        variant="secondary"
        className="self-start"
        disabled={save.isPending}
      >
        {t('billing.transferSave')}
      </Button>
    </form>
  )
}
