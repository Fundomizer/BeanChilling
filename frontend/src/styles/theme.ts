export const COLORS = {
    // TODO add color scheme here
    accentColor: '#553737',
    headerTextColor: '#49291C',
    textInputBorderColor: '#C5C1C1',
    placeholderText: '',
    mainTextColor: '#000',      // Body text and header icons

    // Screen chrome
    background: '#F5F2EC',      // App canvas: near-white, faintly warm
    surface: '#FCFBF8',         // Cards and raised surfaces
    brandText: '#5A2610',       // Titles, headings, card text
    divider: '#DCCDB4',         // Hairline under the header

    // Bottom navigation. The redesign sits the bar on a near-white surface,
    // lighter than the page cream, and marks the active tab in green rather
    // than by weight or a pill.
    tabBarBackground: '#FCFBF8',
    tabBarBorder: '#EDE4D6',
    tabBarActive: '#4E7A3A',
    tabBarInactive: '#8B8078',
    onTabBar: '#FFFFFF',

    // Weather panel
    weatherPanel: 'rgba(27, 54, 123, 0.9)',
    onWeatherPanel: '#FFFFFF',
    onWeatherPanelMuted: 'rgba(255, 255, 255, 0.65)',
    weatherSeries: '#F2E4B8',   // Chart stroke and fill

    // Notification list (Figma frame 511:64)
    listRow: '#EADBC1',         // Banded row background
    listSeparator: '#DCCDB4',
    mutedText: '#B2947B',       // Timestamps
    endOfList: '#706A67',       // "You are all updated!"
    unreadDot: '#423838',

    // Settings (Figma frames 505:455 / 644:5768)
    settingsTopic: '#97745F',
    settingsBullet: '#784643',
    switchTrackOn: '#000000',
    switchTrackOff: '#C5C1C1',

    // Profile (Figma frame 504:381)
    menuCard: '#FFFFFF',
    menuSeparator: '#F3F2F2',
    menuLabel: '#534C4E',
    chevron: '#716665',
    roleText: '#6D3E29',
    logoutSurface: '#FBF5F5',

    // Navigation drawer (Figma frame 512:179)
    drawerBackground: '#ECD4AA',
    drawerDivider: '#836666',
    drawerClose: '#87492E',
    drawerItem: '#514540',
    drawerLogout: '#534C4E',

    // Farm and harvesting cards
    cardSurface: '#EADBC1',     // Inset card on the app canvas
    cardMeta: '#8A6A50',        // Owner and address under a card title
    cardBorder: '#E8E0D4',      // Outline the redesign draws around each card
    cardFooter: '#E9E3D6',      // Tinted band holding a card's buttons
    cardDivider: '#EFE9DE',     // Rule between a card's sections

    // Figures, tinted by what they count
    amber: '#B5751F',           // Robusta, and the second farm's yield bar
    chipMutedSurface: '#E9EDE4',

    // Forms (add farm, add record)
    inputSurface: '#FDFBF7',    // Text inputs, dropdowns and note boxes
    inputBorder: '#D9CBB4',
    inputPlaceholder: '#A79684',
    chipSurface: '#CFE0C3',     // Permission chips
    chipText: '#2F4A24',

    // Dashboard hero block (Figma Make redesign v13)
    headerSurface: '#3B2418',       // Dark brown block behind the greeting
    onHeaderSurface: '#FBF6EC',
    onHeaderSurfaceMuted: 'rgba(251, 246, 236, 0.62)',
    accentGreen: '#4E7A3A',         // Quick-action glyphs, positive accents
    sectionLabel: '#9A7E68',        // Small-caps labels above each block

    // Activity dots on the dashboard, by category
    dotGrowth: '#4E7A3A',
    dotHarvest: '#C8802A',
    dotNeutral: '#8A6A50',

    // Semantic
    positive: '#11C00B',
    negative: '#C0140B',
    neutral: '#5A2610',
} as const

export const TYPOGRAPHY = {
    fontFamily: 'Outfit',
    /**
     * The display face used for the wordmark, the user's name and the stat
     * figures. The redesign draws these in a serif; only Outfit is bundled, so
     * this falls back to the platform serif. Swap this one value once a display
     * face is added to src/assets/fonts and linked.
     */
    displayFamily: 'serif',
    sizes: {
        xLarge: 32,
        display: 28,    // Dashboard stat values
        large: 26,
        title: 24,      // App title in the screen header
        big: 22,
        medium: 18,
        normal: 14,
        xSmall: 12,     // Captions, breakdown rows
        small: 10,
        xxSmall: 9,     // Bottom tab labels
        h1: 26,
        h2: 22,
        h3: 20,
        h4: 18,
        h5: 16,
    },
    /**
     * The redesign sets tabular figures - farm stats, yields, harvest totals -
     * in a monospace face so the columns line up.
     */
    monoFamily: 'monospace',
    /** Letter spacing for the small-caps section labels. */
    tracking: {
        wide: 0.8,
        wider: 1.2,
    },
    weights: {
        thin: '100',
        light: '300',
        regular: '400',
        medium: '500',
        large: '600',
        bold: '700',
    }
} as const

export const SPACING = {
    // TODO Add spacing here
    container: {
        elementSpacing: 10
    },
    screen: {
        horizontal: 20,     // Left/right gutter
        sectionGap: 24,     // Between major sections
    },
    grid: {
        gutter: 16,         // Between grid cells
        rowGap: 20,
    },
    card: {
        padding: 16,
    },
} as const

export const COMPONENT_STYLES = {
    buttonBorderRadius: 5,
    textInputBorderRadius: 15,
    cardBorderRadius: 20,
    panelBorderRadius: 24,
    pillBorderRadius: 15,
} as const

/**
 * Drop shadow shared by every raised card. Kept here so iOS and Android stay
 * in step: RN needs `elevation` for Android and the shadow* props for iOS.
 */
export const CARD_SHADOW = {
    shadowColor: '#000000',
    shadowOffset: { width: 1, height: 5 },
    shadowOpacity: 0.25,
    shadowRadius: 9,
    elevation: 4,
} as const

/**
 * A lighter shadow than CARD_SHADOW, for the many small cards the redesigned
 * dashboard puts on one screen - the heavy one stacks up and muddies them.
 */
export const CARD_SHADOW_SOFT = {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
} as const

export const BUTTON_STYLES = {
    base: {
        button: {
            outlineColor: COLORS.accentColor,
            backgroundColor: COLORS.accentColor,
            borderRadius: COMPONENT_STYLES.buttonBorderRadius,
        },
        label: {
            color: 'white',
            fontSize: TYPOGRAPHY.sizes.normal,
        }
    },
    outlinedOnly: {
        button: {
            outlineColor: COLORS.accentColor,
            outlineWidth: 3,
            borderRadius: COMPONENT_STYLES.buttonBorderRadius,
        },
        label: {
            color: COLORS.accentColor,
            fontSize: TYPOGRAPHY.sizes.normal,
        }
    }
} as const 