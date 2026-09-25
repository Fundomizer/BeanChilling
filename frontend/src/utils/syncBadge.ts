import type { OutboxStatus } from '../services/offline/outbox';

/** How a record still in the outbox is labelled wherever it's listed. */
export function syncBadge(state?: OutboxStatus): { label: string; tone: 'waiting' | 'problem' } | undefined {
    switch (state) {
        case 'pending':
            return { label: 'Waiting to upload', tone: 'waiting' }
        case 'awaiting-confirmation':
            return { label: 'Confirm variety to upload', tone: 'problem' }
        case 'needs-attention':
            return { label: "Couldn't upload", tone: 'problem' }
        default:
            return undefined
    }
}
