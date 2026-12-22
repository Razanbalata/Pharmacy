import { db } from '@/app/mocks/db'

/** Plan prices as if the platform owner had set them; the database resets before every test. */
export function setPlanPrices(prices: Partial<Record<'basic' | 'pro' | 'yearly', number>>) {
  Object.assign(db.planPrices, prices)
}

/** Where to transfer, as if the platform owner had written it. */
export function setTransferDetails(details: string | null) {
  db.transferDetails = details
}

/** The signed-in mock user is on a temporary password, as after the manager adds them. */
export function requirePasswordChange(role: 'manager' | 'pharmacist' | 'cashier') {
  db.mustChangePassword.add(role)
}

/** The pharmacy sells prescription-only medicines only with the prescription written down. */
export function requirePrescriptions() {
  db.settings.sale.requirePrescription = true
}

/** An insurer the manager added, covering this share of a sale. */
export function addPayer(name: string, coverage: number) {
  const id = Math.max(0, ...db.payers.map((item) => item.id)) + 1
  db.payers.push({ id, name, kind: 'insurance', coverage, phone: null, note: '', active: true })
  return id
}

/** Shekels for one dollar and one dinar, as if the manager had set them. */
export function setRates(rates: { usd?: number | null; jod?: number | null }) {
  Object.assign(db.settings.sale.rates, rates)
}

/** A chronic medicine on a customer, due on the given date. */
export function addRefillPlan(
  customerId: number,
  productId: number,
  nextDue: string,
  everyDays = 30,
) {
  const id = Math.max(0, ...db.refillPlans.map((plan) => plan.id)) + 1
  db.refillPlans.push({
    id,
    customerId,
    productId,
    everyDays,
    nextDue,
    lastFilledOn: null,
    remindedAt: null,
    active: true,
    note: '',
  })
  return id
}

/** The pharmacy as the server would report it once its plan lapsed or it was suspended. */
export function setPharmacyStatus(status: 'active' | 'lapsed' | 'suspended') {
  db.pharmacyStatus = status
}

/** The day the pharmacy's plan runs to, as if it had been paid that far. */
export function setPlanEndsAt(date: string) {
  db.planEndsAt = date
}

/** A subscription payment of this pharmacy that the platform owner confirmed. */
export function addConfirmedPayment(amount: number, paidUntil: string) {
  const id = Math.max(0, ...db.subscriptionPayments.map((item) => item.id)) + 1
  db.subscriptionPayments.push({
    id,
    date: '2026-11-20T10:00:00+02:00',
    pharmacy: { id: db.profile.id, name: db.profile.name },
    plan: 'basic',
    amount,
    method: 'تحويل بنك فلسطين',
    receiptUrl: null,
    status: 'confirmed',
    rejectionReason: null,
  })
  db.paymentPeriods[id] = { confirmedAt: '2026-11-21T09:00:00+02:00', paidUntil }
  return id
}

/** The platform's nightly copy, as the pharmacy's settings see it. */
export function setLastAutoBackup(at: string | null) {
  db.settings.backup.lastAutoBackupAt = at
}
