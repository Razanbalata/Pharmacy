import { createDeviceStorage, createOutbox } from './outbox'

export { createDeviceStorage, createMemoryStorage, createOutbox } from './outbox'
export type { Outbox, OutboxEntry, OutboxSender, OutboxStorage, SendResult } from './outbox'
export { useOnlineStatus } from './online-status'
export { useOutboxCount, useOutboxEntries } from './use-outbox-count'
export { OFFLINE_PREFIX, readStored, removeStored, writeStored } from './storage'
export { persisted } from './persisted'

/**
 * The app's single outbox, kept on the device. Not under OFFLINE_PREFIX: signing out must not lose a sale
 * that is still waiting to be sent.
 */
export const outbox = createOutbox(createDeviceStorage('ps.outbox'))
