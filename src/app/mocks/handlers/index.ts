import { alertHandlers } from './alerts'
import { catalogHandlers } from './catalog'
import { customerHandlers } from './customers'
import { dashboardHandlers } from './dashboard'
import { backupHandlers } from './backups'
import { errorHandlers } from './errors'
import { helpHandlers } from './help'
import { financeHandlers } from './finance'
import { reportHandlers } from './reports'
import { assistantHandlers } from './assistant'
import { platformHandlers } from './platform'
import { importHandlers } from './imports'
import { payerHandlers } from './payers'
import { paymentAccountHandlers } from './payment-accounts'
import { refillHandlers } from './refills'
import { purchaseHandlers } from './purchases'
import { salesHandlers } from './sales'
import { stockHandlers } from './stock'
import { joinRequestHandlers } from './join-requests'
import { onboardingHandlers, pharmacyHandlers } from './pharmacy'
import { loginHandlers, passwordHandlers } from './session'
import { activityHandlers, settingsHandlers, staffHandlers } from './staff'

/**
 * The fake endpoints, in groups. A group named in VITE_LIVE_MODULES is left out,
 * so its requests go to Laravel and every other group stays fake.
 */
export const handlerGroups = {
  login: loginHandlers,
  errors: errorHandlers,
  help: helpHandlers,
  backups: backupHandlers,
  password: passwordHandlers,
  join: joinRequestHandlers,
  pharmacy: pharmacyHandlers,
  onboarding: onboardingHandlers,
  staff: staffHandlers,
  settings: settingsHandlers,
  activity: activityHandlers,
  alerts: alertHandlers,
  catalog: catalogHandlers,
  imports: importHandlers,
  purchases: purchaseHandlers,
  payers: payerHandlers,
  paymentAccounts: paymentAccountHandlers,
  refills: refillHandlers,
  stock: stockHandlers,
  sales: salesHandlers,
  customers: customerHandlers,
  finance: financeHandlers,
  dashboard: dashboardHandlers,
  reports: reportHandlers,
  assistant: assistantHandlers,
  platform: platformHandlers,
}

export type HandlerGroup = keyof typeof handlerGroups

/** Every fake endpoint. */
export const handlers = Object.values(handlerGroups).flat()

/** The fake endpoints, without the groups that are already live on Laravel. */
export function fakeHandlers(live: readonly string[]) {
  return Object.entries(handlerGroups)
    .filter(([name]) => !live.includes(name))
    .flatMap(([, group]) => group)
}
