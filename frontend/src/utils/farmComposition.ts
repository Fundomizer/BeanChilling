/** "1,280" or 1280 -> 1280; blank or unparseable -> 0. */
function count(value: string | number | null | undefined): number {
    const parsed = Number(String(value ?? '').replace(/,/g, ''))
    return Number.isFinite(parsed) ? parsed : 0
}

/**
 * "128 trees · 66% Arabica · 34% Robusta": a farm's tree count and its
 * variety split, as the roaster farm card and Farm details show it.
 */
export function farmComposition(
    treeCount: string | number | null | undefined,
    arabicaCount: string | number | null | undefined,
    robustaCount: string | number | null | undefined,
): string {
    const total = count(treeCount)
    if (total === 0) return 'No trees documented yet'

    const trees = `${total.toLocaleString()} ${total === 1 ? 'tree' : 'trees'}`
    const arabica = Math.round((count(arabicaCount) / total) * 100)
    const robusta = Math.round((count(robustaCount) / total) * 100)
    return `${trees} · ${arabica}% Arabica · ${robusta}% Robusta`
}
