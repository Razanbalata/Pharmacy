import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { pharmacyQueries } from '@/entities/pharmacy'
import { formatMoney } from '@/shared/lib/money'
import { usePrintWhenReady } from '@/shared/lib/print'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'

export interface ReturnSlip {
  number: string
  invoiceNumber: string
  amount: number
  /** How the money went back, already in words. */
  refund: string
  at: Date
  lines: { key: string; name: string; quantity: number; unit: string; total: number }[]
}

interface ReturnSlipDialogProps {
  slip: ReturnSlip
  onClose: () => void
}

/** The paper the customer takes after a return, 80 mm wide like the sale receipt. Prints by itself. */
export function ReturnSlipDialog({ slip, onClose }: ReturnSlipDialogProps) {
  const { t } = useTranslation()
  const { data: profile } = useQuery(pharmacyQueries.profile())
  usePrintWhenReady(slip.number, Boolean(profile))
  const date = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(slip.at)
  const row = 'flex justify-between gap-2'

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('returns.slip.title')}
      footer={
        <>
          <Button variant="secondary" onClick={() => window.print()}>
            {t('receipt.print')}
          </Button>
          <Button onClick={onClose}>{t('returns.slip.finish')}</Button>
        </>
      }
    >
      <div className="print-area max-h-[60vh] overflow-y-auto rounded-md border border-border">
        <div
          aria-label={t('returns.slip.title')}
          className="mx-auto flex w-[80mm] max-w-full flex-col gap-2 bg-white p-4 font-mono text-[12px] leading-snug text-black"
        >
          <div className="text-center">
            <p className="text-[14px] font-bold">{profile?.name}</p>
            <p>{profile?.address}</p>
            <p>
              <bdi dir="ltr">{profile?.phone}</bdi>
            </p>
            <p className="mt-1 font-bold">{t('returns.slip.title')}</p>
          </div>
          <div className="border-y border-dashed border-black py-1.5">
            <p className={row}>
              <span>{t('returns.slip.number')}</span>
              <bdi dir="ltr">{slip.number}</bdi>
            </p>
            <p className={row}>
              <span>{t('returns.slip.invoice')}</span>
              <bdi dir="ltr">{slip.invoiceNumber}</bdi>
            </p>
            <p className={row}>
              <span>{t('returns.slip.date')}</span>
              <bdi dir="ltr">{date}</bdi>
            </p>
          </div>
          <ul className="flex flex-col gap-1">
            {slip.lines.map((line) => (
              <li key={line.key}>
                <bdi className="block">{line.name}</bdi>
                <span className={row}>
                  <span>
                    {line.quantity} {line.unit}
                  </span>
                  <span>{formatMoney(line.total)}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="border-t border-dashed border-black pt-1.5">
            <p className={`${row} text-[14px] font-bold`}>
              <span>{t('returns.slip.total')}</span>
              <span>{formatMoney(slip.amount)} ₪</span>
            </p>
            <p className={row}>
              <span>{t('returns.slip.refund')}</span>
              <span>{slip.refund}</span>
            </p>
          </div>
        </div>
      </div>
    </Dialog>
  )
}
