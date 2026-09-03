import { ImageSourcePropType } from 'react-native';

/**
 * Illustration registry for dashboard stat tiles.
 *
 * The backend sends an `icon_key` string. Metro cannot resolve a `require()`
 * built at runtime, so every asset has to be listed statically here and looked
 * up by key. Adding an illustration means dropping the file in this folder and
 * adding one line below.
 */
export const DASHBOARD_ICONS = {
    totalYield: require('./total-yield.png'),
    activeFarms: require('./active-farms.png'),
    daysTillHarvest: require('./days-till-harvest.png'),
    coffeeTrees: require('./coffee-trees.png'),
} as const

export type DashboardIconKey = keyof typeof DASHBOARD_ICONS

/**
 * Resolves an icon key to an image source. Returns undefined for unknown keys
 * so a tile the backend adds before its artwork exists still renders its value
 * and label instead of crashing the screen.
 */
export function resolveDashboardIcon(key: string): ImageSourcePropType | undefined {
    return DASHBOARD_ICONS[key as DashboardIconKey]
}
