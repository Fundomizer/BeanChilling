import { COLORS } from '../styles/theme';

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
    support: 'help-circle',
    access: 'share-variant',
    failed_login: 'shield-alert-outline',
}

const FALLBACK = 'history'

/**
 * Dot colour for the dashboard's activity preview.
 *
 * The designs tint the marker by what happened - growth in green, harvesting in
 * amber, everything else neutral - so the list reads at a glance.
 */
const DOT_BY_CATEGORY: Record<string, string> = {
    tree: COLORS.dotGrowth,
    farm: COLORS.dotGrowth,
    record: COLORS.dotHarvest,
    harvest: COLORS.dotHarvest,
}

export function resolveActivityDot(category?: string): string {
    if (!category) return COLORS.dotNeutral
    return DOT_BY_CATEGORY[category] ?? COLORS.dotNeutral
}

export function resolveActivityIcon(category?: string): string {
    if (!category) return FALLBACK
    return ACTIVITY_ICONS[category] ?? FALLBACK
}
