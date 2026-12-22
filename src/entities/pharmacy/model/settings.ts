export type ReceiptSize = '80mm' | '58mm' | 'A4'

/** Everything that differs between pharmacies, each with a default from the server. */
export interface PharmacySettings {
  sale: {
    paymentMethods: { cash: boolean; bankApp: boolean; credit: boolean }
    /** e.g. "بنك فلسطين، جوال باي" */
    defaultDebtLimit: number
    returnDays: number
    shiftsEnabled: boolean
    sellByUnit: boolean
    sellAtZero: boolean
    /** A prescription-only medicine is sold only with the prescription written down. */
    requirePrescription: boolean
    /** Shekels for one dollar and for one dinar; null: that currency is not taken at the till. */
    rates: { usd: number | null; jod: number | null }
  }
  stock: {
    expiryAlertDays: number
    defaultMinStock: number
    dailyDigest: boolean
  }
  print: {
    receiptSize: ReceiptSize
    autoPrint: boolean
    footer: string
    labelSize: '38x25' | '50x30'
  }
  backup: {
    lastBackupAt: string | null
    /** The platform's nightly copy of the whole system. */
    lastAutoBackupAt?: string | null
  }
}

export type PharmacySettingsInput = Omit<PharmacySettings, 'backup'>
