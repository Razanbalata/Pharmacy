import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ExternalLink, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { helpQueries, helpSections, setHelpVideos } from '@/entities/platform/help'
import { Button } from '@/shared/ui/button'
import { Combobox } from '@/shared/ui/combobox'
import { Field, Input } from '@/shared/ui/field'
import { toast } from '@/shared/ui/toast'

const ENTRIES = helpSections.flatMap((section) => section.entries)
const OPTIONS = ENTRIES.map((entry) => ({
  value: entry.id,
  label: `${entry.id} · ${entry.name}`,
  keywords: entry.button,
}))
const NAMES = new Map(ENTRIES.map((entry) => [entry.id, entry.name]))

/**
 * A link to the walkthrough video of a guide entry. Every pharmacy sees it in the help panel
 * the moment it is saved: no new release.
 */
export function HelpVideosForm() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { data: videos = {} } = useQuery(helpQueries.videos())
  const [entryId, setEntryId] = useState<string | null>(null)
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | undefined>()

  const save = useMutation({
    mutationFn: setHelpVideos,
    onSuccess: (saved) => {
      queryClient.setQueryData(helpQueries.videos().queryKey, saved)
      toast.success(t('helpVideos.saved'))
    },
    onError: () => toast.error(t('validation.serverError')),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!entryId) {
      setError(t('helpVideos.pickEntry'))
    } else if (!/^https:\/\/\S+$/.test(url.trim())) {
      setError(t('helpVideos.badUrl'))
    } else {
      setError(undefined)
      save.mutate({ [entryId]: url.trim() }, { onSuccess: () => setUrl('') })
    }
  }

  const saved = Object.entries(videos)

  return (
    <div className="flex flex-col gap-4">
      <form
        noValidate
        onSubmit={submit}
        className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end"
      >
        <Field label={t('helpVideos.entry')}>
          {(field) => (
            <Combobox
              {...field}
              options={OPTIONS}
              value={entryId}
              onChange={(value) => {
                setEntryId(value)
                setUrl(value ? (videos[value] ?? '') : '')
              }}
              placeholder={t('helpVideos.entryPlaceholder')}
            />
          )}
        </Field>
        <Field label={t('helpVideos.url')} error={error}>
          {(field) => (
            <Input
              {...field}
              dir="ltr"
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://"
            />
          )}
        </Field>
        <Button
          type="submit"
          size="sm"
          variant="secondary"
          disabled={save.isPending}
          className="md:mb-0.5"
        >
          {t('helpVideos.save')}
        </Button>
      </form>

      <p className="text-caption text-ink-muted">
        {t('helpVideos.count', { count: saved.length, total: ENTRIES.length })}
      </p>
      {saved.length > 0 && (
        <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
          {saved.map(([id, link]) => (
            <li key={id} className="flex items-center gap-3 px-3 py-2 text-small">
              <span className="tabular text-ink-muted">{id}</span>
              <span className="min-w-0 flex-1 truncate">{NAMES.get(id) ?? id}</span>
              <a
                href={link}
                target="_blank"
                rel="noreferrer"
                aria-label={t('helpVideos.open', { name: NAMES.get(id) ?? id })}
                className="text-platform-accent"
              >
                <ExternalLink aria-hidden className="size-4" />
              </a>
              <button
                type="button"
                onClick={() => save.mutate({ [id]: '' })}
                aria-label={t('helpVideos.remove', { name: NAMES.get(id) ?? id })}
                className="text-ink-muted hover:text-danger"
              >
                <Trash2 aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
