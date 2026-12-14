import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { paymentAccountQueries, type PaymentAccount } from '@/entities/payment-account'
import { PaymentAccountFormDrawer } from '@/features/payment-account/manage'
import { SettingsSection } from '@/features/settings/edit-settings'
import { Button } from '@/shared/ui/button'

/**
 * The wallets and bank accounts transfers go through. Saved one by one, apart from the settings form;
 * the drawer opens outside the form, as forms cannot nest.
 */
export function PaymentAccountsSection() {
  const { t } = useTranslation()
  const { data: accounts = [] } = useQuery(paymentAccountQueries.list())
  const [editing, setEditing] = useState<PaymentAccount | 'new' | null>(null)

  return (
    <SettingsSection id="accounts" title={t('settings.sections.accounts')}>
      <p className="pb-3 text-small text-ink-muted">{t('paymentAccounts.intro')}</p>
      {accounts.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-5 text-center text-body text-ink-muted">
          {t('paymentAccounts.empty')}
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
          {accounts.map((account) => (
            <li
              key={account.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-body-strong">
                  {account.name}
                  <span className="rounded-pill bg-surface-200 px-2 text-caption font-normal text-ink-muted">
                    {t(`paymentAccounts.kinds.${account.kind}`)}
                  </span>
                  {account.onReceipt && account.active && (
                    <span className="rounded-pill bg-brand-soft px-2 text-caption font-normal text-brand-strong">
                      {t('paymentAccounts.onReceipt')}
                    </span>
                  )}
                  {!account.active && (
                    <span className="rounded-pill bg-warning-soft px-2 text-caption font-normal text-warning">
                      {t('paymentAccounts.off')}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-small text-ink-muted">
                  {account.number && (
                    <span dir="ltr" className="tabular">
                      {account.number}
                    </span>
                  )}
                  {account.number && account.holder && ' · '}
                  {account.holder}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setEditing(account)}
              >
                {t('paymentAccounts.edit')}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Button type="button" variant="secondary" className="mt-3" onClick={() => setEditing('new')}>
        {t('paymentAccounts.add')}
      </Button>
      {editing &&
        createPortal(
          <PaymentAccountFormDrawer
            open
            onClose={() => setEditing(null)}
            account={editing === 'new' ? null : editing}
          />,
          document.body,
        )}
    </SettingsSection>
  )
}
