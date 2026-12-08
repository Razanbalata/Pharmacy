import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { whatsappLink } from '@/shared/lib/validation'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import type { ApprovedJoinRequest } from '../model/types'

/**
 * Shows the activation link once, right after approving. It also went out on WhatsApp
 * automatically; this is for when that message did not arrive.
 */
export function ActivationLinkDialog({
  request,
  onClose,
}: {
  request: ApprovedJoinRequest | null
  onClose: () => void
}) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  if (!request) return null

  const link = request.activationLink
  const message = t('platform.requests.linkMessage', {
    owner: request.ownerName,
    pharmacy: request.pharmacyName,
    link,
  })
  const close = () => {
    setCopied(false)
    onClose()
  }

  return (
    <Dialog
      open
      onClose={close}
      title={t('platform.requests.linkTitle', { pharmacy: request.pharmacyName })}
      description={t('platform.requests.linkBody')}
      footer={
        <>
          <a
            href={whatsappLink(request.phone, message)}
            target="_blank"
            rel="noreferrer"
            className="flex h-10 items-center rounded-md bg-success px-4 text-body font-semibold text-surface-100"
          >
            {t('platform.requests.linkWhatsapp')}
          </a>
          <Button variant="ghost" onClick={close}>
            {t('platform.requests.linkDone')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3 rounded-md border border-dashed border-border-strong bg-surface-0 p-3">
          <input
            readOnly
            dir="ltr"
            aria-label={t('platform.requests.linkLabel')}
            value={link}
            onFocus={(event) => event.currentTarget.select()}
            className="min-w-0 flex-1 bg-transparent text-small text-ink outline-none"
          />
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              void navigator.clipboard?.writeText(link).catch(() => undefined)
              setCopied(true)
            }}
          >
            {copied ? t('platform.requests.linkCopied') : t('platform.requests.linkCopy')}
          </Button>
        </div>
        <p className="text-small text-ink-muted">{t('platform.requests.linkExpiry')}</p>
      </div>
    </Dialog>
  )
}
