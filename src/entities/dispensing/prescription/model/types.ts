/** How far back the prescriptions log looks. */
export const PRESCRIPTION_PERIODS = [7, 30, 90, 365] as const
export type PrescriptionPeriod = (typeof PRESCRIPTION_PERIODS)[number]

/** One prescription a sale was made on, as the log lists it. */
export interface PrescriptionRecord {
  id: number
  date: string
  at: string
  doctor: string
  patient: string
  patientPhone: string | null
  note: string
  hasImage: boolean
  invoice: { id: number; number: string } | null
  /** The prescription-only medicines on the invoice. */
  items: string[]
  user: string | null
}

export interface PrescriptionFilters {
  search: string
  days: PrescriptionPeriod
}
