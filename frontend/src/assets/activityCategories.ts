/**
 * Activity log icons.
 *
 * Unlike notifications these are plain glyphs with no coloured badge, matching
 * Figma frame 512:310. The backend sends a category; unknown values fall back
 * to a neutral history glyph so a new activity type still renders.
 */
export const ACTIVITY_ICONS: Record<string, string> = {
    farm: 'barn',
    profile: 'account',
    password: 'lock',
    signup: 'account-check',
    tree: 'sprout',
    record: 'clipboard-text',
    export: 'file-export',
    login: 'login',
}

const FALLBACK = 'history'

export function resolveActivityIcon(category?: string): string {
    if (!category) return FALLBACK
    return ACTIVITY_ICONS[category] ?? FALLBACK
}
