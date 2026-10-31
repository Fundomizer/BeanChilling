/**
 * How a farm processes its cherries, shown to roasters on the farm's page.
 * The values match PROCESSING_METHODS in backend/app/models/farm.py.
 */
export const PROCESSING_METHODS = [
    { value: 'washed', label: 'Washed' },
    { value: 'natural', label: 'Natural' },
    { value: 'honey', label: 'Honey' },
    { value: 'other', label: 'Other' },
] as const

export type ProcessingMethod = typeof PROCESSING_METHODS[number]['value']

export function processingLabel(method: ProcessingMethod): string {
    return PROCESSING_METHODS.find((option) => option.value === method)?.label ?? method
}
