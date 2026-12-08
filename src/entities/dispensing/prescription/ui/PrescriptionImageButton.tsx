import { FileImage } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getPrescriptionImage } from '../api/prescription-api'

/**
 * Opens the prescription's photo in a new tab. The tab is opened at the click, so the browser does not
 * block it, and then shows the photo once it has been fetched with the session.
 */
export function PrescriptionImageButton({ id, label }: { id: number; label?: string }) {
  const { t } = useTranslation()
  const [failed, setFailed] = useState(false)

  async function open() {
    setFailed(false)
    const tab = window.open('', '_blank')
    try {
      const url = URL.createObjectURL(await getPrescriptionImage(id))
      if (tab) tab.location.href = url
      else window.location.assign(url)
    } catch {
      tab?.close()
      setFailed(true)
    }
  }

  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        onClick={() => void open()}
        aria-label={label}
        className="inline-flex items-center gap-1.5 text-small font-semibold text-brand-strong hover:underline"
      >
        <FileImage aria-hidden className="size-4" />
        {t('prescriptions.image')}
      </button>
      {failed && (
        <span role="alert" className="text-caption text-danger">
          {t('prescriptions.imageOpenFailed')}
        </span>
      )}
    </span>
  )
}
