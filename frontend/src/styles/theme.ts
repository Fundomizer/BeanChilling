import { MD3LightTheme } from 'react-native-paper';

export const COLORS = {

    accentColor: '#553737',
    headerTextColor: '#49291C',
    textInputBorderColor: '#C5C1C1',
    placeholderText: '',
    mainTextColor: '#000',      // Body text and header icons
    white: 'white', // Just plain ass white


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
    // An unpicked option in a pill row: darker than mutedInk, because it is a
    // choice the user can still make, not disabled text
    unpickedOption: '#6B6558',

    // Forms (add farm, add record)
    inputSurface: '#FDFBF7',    // Text inputs, dropdowns and note boxes
    inputBorder: '#D9CBB4',
    inputPlaceholder: '#A79684',
    chipSurface: '#CFE0C3',     // Permission chips
    chipText: '#2F4A24',

    // Map and tree records (the GIS flow)
    //
    // These screens arrived with their own palette. The values are kept exactly
    // as they were rather than snapped to near neighbours: several sit only a
    // few units from an existing token, and rounding them would repaint the
    // flow while pretending to be a refactor.
    mapCanvas: '#FBF8F2',            // Page ground and card fill on the map screens
    inkText: '#2E2B26',              // Primary label ink
    mutedInk: '#8A8578',             // Secondary labels and glyphs
    tintedFill: '#EFE9DA',           // Soft filled chips, note boxes, quiet buttons
    arabicaGreen: '#4C7A57',         // Arabica badges and figures
    robustaBrown: '#573B23',         // Robusta tree pins and their legend badge
    arabicaGreenDeep: '#3C5A45',     // The map's primary action
    healthSurface: '#E3ECE4',        // Ground behind a health pill
    imagePlaceholder: '#DDD6C4',     // Empty photo well
    imageScrim: 'rgba(20, 24, 20, 0.45)',   // Controls sitting on a photo
    mapControlSurface: 'rgba(20, 24, 20, 0.75)',  // A chip or button floating on map tiles
    mapPinHalo: 'rgba(181, 117, 31, 0.22)',       // The soft ring around a placed location pin
    faintInk: '#A39D8C',             // Qualifiers and captions, quieter than mutedInk
    commitSurface: '#7A3B36',        // The deep maroon on a sheet's commit action

    // Destructive, tinted rather than solid
    dangerSurface: '#F6E4E1',
    dangerBorder: '#E7B9B2',
    dangerInk: '#B23B2E',

    // Dashboard hero block (Figma Make redesign v13)
    headerSurface: '#3B2418',       // Dark brown block behind the greeting
    onHeaderSurface: '#FBF6EC',
    onHeaderSurfaceMuted: 'rgba(251, 246, 236, 0.62)',
    headerControl: 'rgba(251, 246, 236, 0.16)',   // A control lifted off the hero block
    accentGreen: '#4E7A3A',         // Quick-action glyphs, positive accents
    sectionLabel: '#9A7E68',        // Small-caps labels above each block

    // Activity dots on the dashboard, by category
    dotGrowth: '#4E7A3A',
    dotHarvest: '#C8802A',
    dotNeutral: '#8A6A50',

    // Roaster redesign (Figma "Start · Coffee farms" and the screens it opens).
    // Named for their role in that file so they can be read against it.
    rdSurface: '#F7F4F1',            // Page ground
    rdShell: '#F3E6DA',              // Header band on the farm list
    rdContainerHigh: '#E6E0DA',      // Map wells, bar tracks, a pressed card
    rdContainer: '#ECE7E2',          // The owner's bottom navigation bar
    rdCard: '#FFFFFF',               // Cards: no border, no shadow
    rdBorder: '#7D7268',             // Outlined pills and the code chip
    rdBorderSubtle: '#D8CFC7',       // Row and footer rules
    rdPrimary: '#8B5E3C',
    rdPrimaryContainer: '#F1DED1',   // Tonal pills, a selected chip
    rdOnPrimaryContainer: '#2B1A12',
    rdOnPrimary: '#FFFFFF',
    rdText: '#1F1A17',
    rdTextSecondary: '#54493F',
    rdCodeGrey: '#8C8C8C',           // " · SCP-01" after a farm name
    rdHarvest: '#8C5A12',            // Harvest figures and the estimate badge
    rdHarvestContainer: '#F8E1B6',   // The estimated range on a bar
    rdEstimateAmber: '#9E731F',      // "Est. next harvest" on a farm card
    rdArabica: '#2E6B45',
    rdArabicaContainer: '#DDEDE2',
    rdRobusta: '#7A3E14',
    // The design gives no Robusta container; the warm primary container is
    // the nearest tint that still reads as Robusta's brown
    rdRobustaContainer: '#F1DED1',
    rdSurfaceInverse: '#2B1A12',     // The QR scanner's camera ground
    rdTextInverse: '#FAEEE6',
    rdOnInverseBar: '#FAEDE5',       // Scanner title and viewfinder corners
    rdHintChip: 'rgba(18, 13, 10, 0.6)',
    rdCameraButton: 'rgba(255, 255, 255, 0.16)',
    rdWordmark: '#5C381F',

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
        // Sizes the GIS screens use that fall between the steps above. Kept so
        // the conversion does not resize a dozen labels; fold them into the
        // scale when that flow gets a design pass.
        caption: 11,
        body: 13,
        lead: 15,
        subhead: 17,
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

/**
 * The roaster redesign's type scale, as ready-made text styles. Only Outfit is
 * bundled, so the design's condensed extra-bold figures are Outfit bold with
 * a little tracking.
 */
export const TEXT_STYLES = {
    headline: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 24, lineHeight: 32, fontWeight: TYPOGRAPHY.weights.bold },
    titleLarge: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 22, lineHeight: 28, fontWeight: TYPOGRAPHY.weights.large },
    titleMedium: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 18, lineHeight: 24, fontWeight: TYPOGRAPHY.weights.large },
    titleSmall: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 16, lineHeight: 24, fontWeight: TYPOGRAPHY.weights.large },
    body: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 14, lineHeight: 20, fontWeight: TYPOGRAPHY.weights.regular },
    bodyLarge: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 16, lineHeight: 24, fontWeight: TYPOGRAPHY.weights.regular },
    labelLarge: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 16, lineHeight: 24, fontWeight: TYPOGRAPHY.weights.large },
    labelMedium: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 14, lineHeight: 20, fontWeight: TYPOGRAPHY.weights.large },
    labelSmall: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 13, lineHeight: 18, fontWeight: TYPOGRAPHY.weights.large },
    tag: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 16, lineHeight: 20, fontWeight: TYPOGRAPHY.weights.bold, letterSpacing: 0.3 },
    tagLarge: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 22, lineHeight: 26, fontWeight: TYPOGRAPHY.weights.bold, letterSpacing: 0.3 },
    figure: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 28, lineHeight: 32, fontWeight: TYPOGRAPHY.weights.bold, letterSpacing: 0.3 },
} as const

/** Corner radii and the page gutter of the roaster redesign. */
export const RD_SHAPE = {
    card: 16,
    chip: 8,
    pill: 999,
    gutter: 16,
} as const

/**
 * Phones and tablets. Content stops growing at a readable line length and
 * sits centred on a tablet, instead of stretching edge to edge; lists of
 * cards switch to two columns from TWO_COLUMNS_FROM wide.
 */
export const LAYOUT = {
    readableWidth: 640,
    wideWidth: 960,
    twoColumnsFrom: 600,
} as const

/** Spread into a scroll view's content style: full width on a phone, a centred column on a tablet. */
export const READABLE_COLUMN = {
    width: '100%',
    maxWidth: LAYOUT.readableWidth,
    alignSelf: 'center',
} as const

/** The same for lists that go two columns wide (Coffee farms, My farms). */
export const WIDE_COLUMN = {
    width: '100%',
    maxWidth: LAYOUT.wideWidth,
    alignSelf: 'center',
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
    softBorderRadius: 16,   // Cards and quiet buttons on the map screens
    mapPinSize: 30,         // A tree marker; its radius is derived, not fixed
    disabledOpacity: 0.6,   // How far an unavailable control is dimmed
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

/**
 * Theme handed to react-native-paper.
 *
 * Paper defaults to following the device colour scheme, which would hand every
 * Paper component a dark palette on a dark-mode phone while the rest of the app
 * stays light. Our design is a single fixed light scheme, so it is pinned here.
 */
export const PAPER_THEME = {
    ...MD3LightTheme,
    colors: {
        ...MD3LightTheme.colors,
        primary: COLORS.accentColor,
        onSurface: COLORS.mainTextColor,
        background: COLORS.background,
        surface: COLORS.surface,
    },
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