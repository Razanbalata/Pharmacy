import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Field } from '@/shared/ui/field'
import { paymentAccountQueries } from '../api/payment-account-api'
import { accountLabel } from '../model/types'

interface AccountPickerProps {
  value: number | null
  onChange: (id: number | null) => void
  /** The question above the list, such as "Transferred to". */
  label: string
  className?: string
}

/**
 * Which of the pharmacy's accounts a transfer used. The first account is chosen at the start; with no
 * accounts yet, a line says where the manager adds them.
 */
export function AccountPicker({ value, onChange, label, className }: AccountPickerProps) {
  const { t } = useTranslation()
  const { data: accounts, isSuccess } = useQuery(paymentAccountQueries.options())

  useEffect(() => {
    if (!isSuccess) return
    const first = accounts[0]
    if (value === null && first) onChange(first.id)
    if (value !== null && !accounts.some((account) => account.id === value)) {
      onChange(first?.id ?? null)
    }
  }, [isSuccess, accounts, value, onChange])

  if (!isSuccess) return null
  if (accounts.length === 0) {
    return <p className="text-caption text-ink-muted">{t('paymentAccounts.none')}</p>
  }
  return (
    <Field label={label} {...(className ? { className } : {})}>
      {(field) => (
        <select
          {...field}
          value={value ?? ''}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-10 rounded-lg border border-border bg-surface-100 px-3 text-body"
        >
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {accountLabel(account)}
            </option>
          ))}
        </select>
      )}
    </Field>
  )
}
