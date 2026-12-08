import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { LanguageToggle } from '@/features/switch-language'
import { ThemeToggle } from '@/features/switch-theme'
import { paths } from '@/shared/config'

type LegalKind = 'terms' | 'privacy'

interface LegalSection {
  title: string
  body: string[]
}

/** One public legal page: a title, a short intro, then numbered sections. */
function LegalPage({ kind }: { kind: LegalKind }) {
  const { t } = useTranslation()
  const sections = t(`legal.${kind}.sections`, { returnObjects: true }) as LegalSection[]
  const other = kind === 'terms' ? 'privacy' : 'terms'

  return (
    <div className="min-h-dvh bg-surface-0 text-ink">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4">
          <Link
            to={paths.welcome}
            className="flex items-center gap-2 text-body text-ink-muted hover:text-ink"
          >
            <ArrowLeft aria-hidden className="size-4 rtl:-scale-x-100" />
            {t('legal.back')}
          </Link>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10">
        <div className="flex flex-col gap-3">
          <h1 className="font-display text-heading text-ink">{t(`legal.${kind}.title`)}</h1>
          <p className="text-small text-ink-muted">{t('legal.updated')}</p>
          <p className="text-body text-ink">{t(`legal.${kind}.intro`)}</p>
        </div>

        <ol className="flex flex-col gap-6">
          {sections.map((section, index) => (
            <li key={section.title} className="flex flex-col gap-2">
              <h2 className="font-display text-subheading text-ink">
                <span className="tabular text-ink-muted">{index + 1}. </span>
                {section.title}
              </h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="text-body leading-relaxed text-ink">
                  {paragraph}
                </p>
              ))}
            </li>
          ))}
        </ol>

        <p className="border-t border-border pt-6 text-body">
          <Link to={paths[other]} className="text-brand underline-offset-4 hover:underline">
            {t(other === 'terms' ? 'legal.otherTerms' : 'legal.otherPrivacy')}
          </Link>
        </p>
      </main>
    </div>
  )
}

export function TermsPage() {
  return <LegalPage kind="terms" />
}

export function PrivacyPage() {
  return <LegalPage kind="privacy" />
}
