import { CircleHelp, Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import {
  helpForPath,
  helpSections,
  searchHelp,
  useHelpVideos,
  type HelpEntry,
} from '@/entities/platform/help'
import { Drawer } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/field'
import { HelpEntryCard } from './HelpEntryCard'

/**
 * The (?) in the bar on every screen. It opens what each button on this screen does,
 * and a search through the whole guide, with the video when one is recorded.
 */
export function HelpButton() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  // Kept per address, so moving to another screen closes the panel.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const [query, setQuery] = useState('')
  const { data: videos } = useHelpVideos(open)

  const { screen, everywhere } = helpForPath(pathname)
  const results = searchHelp(query)
  const searching = query.trim() !== ''

  function list(entries: HelpEntry[]) {
    return (
      <ul className="flex flex-col gap-2">
        {entries.map((entry) => (
          <HelpEntryCard key={entry.id} entry={entry} video={videos?.[entry.id]} />
        ))}
      </ul>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setQuery('')
          setOpenOn(pathname)
        }}
        aria-label={t('help.open')}
        title={t('help.open')}
        className="flex size-10 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-200 hover:text-ink"
      >
        <CircleHelp aria-hidden className="size-5" strokeWidth={2} />
      </button>

      <Drawer
        open={open}
        onClose={() => setOpenOn(null)}
        title={t('help.title')}
        description={t('help.subtitle')}
      >
        {open && (
          <div className="flex flex-col gap-5">
            <label className="relative block">
              <span className="sr-only">{t('help.search')}</span>
              <Search
                aria-hidden
                className="pointer-events-none absolute start-3 top-3 size-4 text-ink-muted"
              />
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('help.searchPlaceholder')}
                className="ps-9"
              />
            </label>

            {searching ? (
              <section aria-label={t('help.results')} className="flex flex-col gap-2">
                {results.length > 0 ? (
                  list(results)
                ) : (
                  <p className="rounded-md bg-surface-100 px-3 py-3 text-small text-ink-muted">
                    {t('help.noResults')}
                  </p>
                )}
              </section>
            ) : (
              <>
                <section aria-labelledby="help-screen" className="flex flex-col gap-2">
                  <h3 id="help-screen" className="font-display text-body-strong">
                    {t('help.thisScreen')}
                  </h3>
                  {screen.length > 0 ? (
                    list(screen)
                  ) : (
                    <p className="text-small text-ink-muted">{t('help.nothingHere')}</p>
                  )}
                </section>
                <section aria-labelledby="help-bar" className="flex flex-col gap-2">
                  <h3 id="help-bar" className="font-display text-body-strong">
                    {t('help.topBar')}
                  </h3>
                  {list(everywhere)}
                </section>
                <section aria-labelledby="help-all" className="flex flex-col gap-2">
                  <h3 id="help-all" className="font-display text-body-strong">
                    {t('help.all')}
                  </h3>
                  <ul className="flex flex-col gap-1.5">
                    {helpSections.map((section) => (
                      <li key={section.id}>
                        <details className="rounded-lg border border-border">
                          <summary className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-body">
                            <span>{section.title}</span>
                            <span className="tabular text-caption text-ink-muted">
                              {section.entries.length}
                            </span>
                          </summary>
                          <div className="px-2 pb-2">{list(section.entries)}</div>
                        </details>
                      </li>
                    ))}
                  </ul>
                </section>
              </>
            )}
          </div>
        )}
      </Drawer>
    </>
  )
}
