/**
 * Maps a stat tile's icon key to a Material Design Icons glyph.
 *
 * The illustrated tiles resolve the same key to a PNG through assets/dashboard;
 * the compact tiles want a small glyph instead. Keeping both registries keyed
 * the same way means the backend still sends one `icon_key` per tile.
 */
const GLYPH_BY_KEY: Record<string, string> = {
    totalPlants: 'sprout',
    farms: 'home-variant-outline',
    arabica: 'coffee-outline',
    robusta: 'coffee',
    totalYield: 'scale-balance',
    activeFarms: 'home-variant-outline',
    daysTillHarvest: 'calendar-clock',
    coffeeTrees: 'tree-outline',
    logHarvest: 'basket-plus-outline',
    scanLeaf: 'line-scan',
}

const FALLBACK_GLYPH = 'chart-box-outline'

/** Unknown keys fall back rather than rendering a blank corner. */
export function resolveStatGlyph(iconKey: string): string {
    return GLYPH_BY_KEY[iconKey] ?? FALLBACK_GLYPH
}
