import { ExternalLink, PlayCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { HelpEntry } from '@/entities/platform/help'

/** A video file plays here; any other link (YouTube and the like) opens outside. */
function isVideoFile(url: string): boolean {
  return /\.(mp4|webm)(\?|#|$)/i.test(url)
}

/**
 * One button explained. Closed it shows what the button does; open, the steps, when, and the video.
 * A link the platform owner set replaces the video shipped with the app.
 */
export function HelpEntryCard({ entry, video }: { entry: HelpEntry; video?: string | undefined }) {
  const { t } = useTranslation()
  const [playing, setPlaying] = useState(false)
  const source = video ?? entry.video

  return (
    <li>
      <details
        className="group rounded-lg border border-border bg-surface-0 open:shadow-card"
        onToggle={(event) => {
          if (!event.currentTarget.open) {
            setPlaying(false)
          }
        }}
      >
        <summary className="flex cursor-pointer list-none flex-col gap-1 p-3 marker:hidden">
          <span className="text-body-strong">«{entry.button}»</span>
          <span className="text-small text-ink-muted">{entry.summary}</span>
        </summary>
        <div className="flex flex-col gap-3 border-t border-border px-3 pt-3 pb-3.5">
          <ol className="flex flex-col gap-2">
            {entry.steps.map((step, index) => (
              <li key={step} className="flex items-start gap-2.5 text-small">
                <span className="tabular flex size-6 shrink-0 items-center justify-center rounded-pill bg-brand-soft text-caption font-semibold text-brand">
                  {index + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
          <p className="rounded-md bg-surface-100 px-3 py-2 text-small">
            <span className="font-semibold">{t('help.when')} </span>
            {entry.when}
          </p>
          {source && isVideoFile(source) && playing && (
            // The videos have music only, and every word is written on screen.
            // eslint-disable-next-line jsx-a11y/media-has-caption
            <video
              src={source}
              controls
              autoPlay
              playsInline
              preload="metadata"
              aria-label={t('help.videoOf', { name: entry.name })}
              className="mx-auto max-h-[70vh] w-auto max-w-full rounded-lg bg-black"
            />
          )}
          {source && isVideoFile(source) && !playing && (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              className="inline-flex items-center gap-1.5 self-start text-small font-semibold text-brand hover:underline"
            >
              <PlayCircle aria-hidden className="size-4" />
              {t('help.watch')}
            </button>
          )}
          {source && !isVideoFile(source) && (
            <a
              href={source}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 self-start text-small font-semibold text-brand hover:underline"
            >
              <ExternalLink aria-hidden className="size-4" />
              {t('help.watch')}
            </a>
          )}
        </div>
      </details>
    </li>
  )
}
