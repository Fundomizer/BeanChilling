/**
 * A map style with its text taken out: town, road and place names are all
 * "symbol" layers. Used on the small farm map cards, where those names are
 * cut off at the card's edge and only the farm pins matter.
 *
 * @param style A MapLibre style as JSON text.
 * @returns The same style as JSON text, without its symbol layers.
 */
export function withoutMapLabels(style: string): string {
    const parsed = JSON.parse(style)
    const layers = Array.isArray(parsed.layers) ? parsed.layers : []
    return JSON.stringify({
        ...parsed,
        layers: layers.filter((layer: { type?: string }) => layer.type !== 'symbol'),
    })
}
