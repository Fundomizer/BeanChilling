/**
 * Reads a typed harvest amount: digits with at most one decimal point or comma
 * ("12,5" is how many phones type it), spaces around it allowed. Anything else
 * ("0x10", "1e9", "1.5.5", "Infinity") is not a number here, where Number()
 * read "0x10" as 16 (QA 2026-11-09, B4). Rounded to the 2 decimals the server
 * keeps.
 */
export function parseKg(text: string | null | undefined): number | null {
    const trimmed = (text ?? '').trim()
    if (!/^\d+([.,]\d+)?$/.test(trimmed)) return null
    return Math.round(Number(trimmed.replace(',', '.')) * 100) / 100
}

/** The smallest amount a record keeps: 0.0001 used to pass "more than 0" and be stored as 0.00 (B5). */
export const MIN_HARVEST_KG = 0.01
