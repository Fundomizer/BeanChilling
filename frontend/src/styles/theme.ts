import { MD3LightTheme } from 'react-native-paper';

// Every token below holds the ledger palette (Redesign 2, change log section 25):
// Paper #F6F7F3, Ink #17231C, Leaf #205C3B, Cherry #B3302A, Husk #6B6258,
// Parchment #E9E5DC, Bean #7A3E14. The older names stay so no screen had to change.
export const COLORS = {

    accentColor: '#205C3B',
    headerTextColor: '#17231C',
    textInputBorderColor: '#6B6258',
    placeholderText: '',
    mainTextColor: '#000',      // Body text and header icons
    white: 'white', // Just plain ass white


    // Screen chrome
    background: '#F6F7F3',      // App canvas: near-white, faintly warm
    surface: '#FFFFFF',         // Cards and raised surfaces
    brandText: '#17231C',       // Titles, headings, card text
    divider: '#E9E5DC',         // Hairline under the header

    // Bottom navigation. The redesign sits the bar on a near-white surface,
    // lighter than the page cream, and marks the active tab in green rather
    // than by weight or a pill.
    tabBarBackground: '#FFFFFF',
    tabBarBorder: '#E9E5DC',
    tabBarActive: '#205C3B',
    tabBarInactive: '#6B6258',
    onTabBar: '#FFFFFF',


    // Notification list (Figma frame 511:64)
    listRow: '#F6F7F3',         // Banded row background
    listSeparator: '#E9E5DC',
    mutedText: '#6B6258',       // Timestamps
    endOfList: '#6B6258',       // "You are all updated!"
    unreadDot: '#17231C',

    // Settings (Figma frames 505:455 / 644:5768)
    settingsTopic: '#6B6258',
    settingsBullet: '#205C3B',
    switchTrackOn: '#205C3B',
    switchTrackOff: '#E9E5DC',

    // Profile (Figma frame 504:381)
    menuCard: '#FFFFFF',
    menuSeparator: '#E9E5DC',
    menuLabel: '#17231C',
    chevron: '#6B6258',
    roleText: '#6B6258',
    logoutSurface: '#F6F7F3',

    // Navigation drawer (Figma frame 512:179)
    drawerBackground: '#ECD4AA',
    drawerDivider: '#836666',
    drawerClose: '#87492E',
    drawerItem: '#514540',
    drawerLogout: '#534C4E',

    // Farm and harvesting cards
    cardSurface: '#F6F7F3',     // Inset card on the app canvas
    cardMeta: '#6B6258',        // Owner and address under a card title
    cardBorder: '#E9E5DC',      // Outline the redesign draws around each card
    cardFooter: '#F6F7F3',      // Tinted band holding a card's buttons
    cardDivider: '#E9E5DC',     // Rule between a card's sections

    // Figures, tinted by what they count
    amber: '#7A3E14',           // Robusta, and the second farm's yield bar
    chipMutedSurface: '#E9E5DC',
    // An unpicked option in a pill row: darker than mutedInk, because it is a
    // choice the user can still make, not disabled text
    unpickedOption: '#6B6258',

    // Forms (add farm, add record)
    inputSurface: '#FFFFFF',    // Text inputs, dropdowns and note boxes
    inputBorder: '#6B6258',
    inputPlaceholder: '#6B6258',
    chipSurface: '#DDEBE2',     // Permission chips
    chipText: '#17231C',

    // Map and tree records (the GIS flow)
    //
    // These screens arrived with their own palette. The values are kept exactly
    // as they were rather than snapped to near neighbours: several sit only a
    // few units from an existing token, and rounding them would repaint the
    // flow while pretending to be a refactor.
    mapCanvas: '#F6F7F3',            // Page ground and card fill on the map screens
    inkText: '#17231C',              // Primary label ink
    mutedInk: '#6B6258',             // Secondary labels and glyphs
    tintedFill: '#E9E5DC',           // Soft filled chips, note boxes, quiet buttons
    arabicaGreen: '#205C3B',         // Arabica badges and figures
    robustaBrown: '#7A3E14',         // Robusta tree pins and their legend badge
    arabicaGreenDeep: '#17231C',     // The map's primary action
    healthSurface: '#DDEBE2',        // Ground behind a health pill
    imagePlaceholder: '#E9E5DC',     // Empty photo well
    imageScrim: 'rgba(20, 24, 20, 0.45)',   // Controls sitting on a photo
    mapControlSurface: 'rgba(20, 24, 20, 0.75)',  // A chip or button floating on map tiles
    mapPinHalo: 'rgba(181, 117, 31, 0.22)',       // The soft ring around a placed location pin
    faintInk: '#6B6258',             // Qualifiers and captions, quieter than mutedInk
    commitSurface: '#205C3B',        // The deep maroon on a sheet's commit action

    // Destructive, tinted rather than solid
    dangerSurface: '#F6E4E1',
    dangerBorder: '#E7B9B2',
    dangerInk: '#B23B2E',

    // Dashboard hero block (Figma Make redesign v13)
    headerSurface: '#17231C',       // Dark brown block behind the greeting
    onHeaderSurface: '#F6F7F3',
    onHeaderSurfaceMuted: 'rgba(251, 246, 236, 0.62)',
    headerControl: 'rgba(251, 246, 236, 0.16)',   // A control lifted off the hero block
    accentGreen: '#205C3B',         // Quick-action glyphs, positive accents
    sectionLabel: '#6B6258',        // Small-caps labels above each block

    // Activity dots on the dashboard, by category
    dotGrowth: '#205C3B',
    dotHarvest: '#B3302A',
    dotNeutral: '#6B6258',

    // Roaster redesign (Figma "Start · Coffee farms" and the screens it opens).
    // Named for their role in that file so they can be read against it.
    rdSurface: '#F6F7F3',            // Page ground
    rdShell: '#EEF2EC',              // Header band on the farm list
    rdContainerHigh: '#E9E5DC',      // Map wells, bar tracks, a pressed card
    rdContainer: '#FFFFFF',          // The owner's bottom navigation bar
    rdCard: '#FFFFFF',               // Cards: no border, no shadow
    rdBorder: '#6B6258',             // Outlined pills and the code chip
    rdBorderSubtle: '#E9E5DC',       // Row and footer rules
    rdPrimary: '#205C3B',
    rdPrimaryContainer: '#DDEBE2',   // Tonal pills, a selected chip
    rdOnPrimaryContainer: '#17231C',
    rdOnPrimary: '#FFFFFF',
    rdText: '#17231C',
    rdTextSecondary: '#6B6258',
    rdCodeGrey: '#6B6258',           // " · SCP-01" after a farm name (4.5:1 on white and on the page ground)
    rdHarvest: '#B3302A',            // Harvest figures and the estimate badge
    rdHarvestContainer: '#F4DAD8',   // The estimated range on a bar
    rdHarvestSure: '#D49B98',        // Home: solid part of next season's bar, up to the low end (expected for sure)
    rdEstimateAmber: '#B3302A',      // "Next harvest: est." on a farm card (same as rdHarvest: #9E731F was 4.3:1)
    // Harvest estimate card on Farm details (Figma update, Nov 10): brown
    // figures and bars; the owner's card adds a solid tan part up to the low
    // end and a tan dashed range
    rdEstimate: '#8C5A12',
    rdEstimateSure: '#D2C1A8',
    rdEstimateRange: '#EAE1D1',
    rdWarningInk: '#7A5410',         // Soft warnings ("unusual amount"): 6:1 on the page ground
    rdWarningBorder: '#C8961E',
    rdWarningContainer: '#FDF1D6',   // Unfinished-tree banner, soft warning ground
    rdButtonQuiet: '#E3E3E3',        // Grey pill button (scanner Cancel)
    rdArabica: '#205C3B',
    rdArabicaContainer: '#DDEBE2',
    rdRobusta: '#7A3E14',
    // The design gives no Robusta container; the warm primary container is
    // the nearest tint that still reads as Robusta's brown
    rdRobustaContainer: '#F1DED1',
    rdSurfaceInverse: '#17231C',     // The QR scanner's camera ground
    rdTextInverse: '#F6F7F3',
    rdOnInverseBar: '#F6F7F3',       // Scanner title and viewfinder corners
    rdHintChip: 'rgba(18, 13, 10, 0.6)',
    rdCameraButton: 'rgba(255, 255, 255, 0.16)',
    rdWordmark: '#205C3B',
    rdSheetHandle: '#C9C3B8',        // The grab bar on a bottom sheet (Figma 663:1710)

    // Semantic
    positive: '#11C00B',
    negative: '#C0140B',
    neutral: '#5A2610',
} as const

export const TYPOGRAPHY = {
    // A font family registered in MainApplication.kt (res/font/outfit.xml), so
    // a fontWeight beside it picks the matching Outfit file
    fontFamily: 'Outfit',
    /**
     * The display face: farm names, the big harvest figures and page
     * headlines. The same neutral sans as the body, set heavier, so the whole
     * app reads in one plain family. Pair it with displayWeight.
     */
    displayFamily: 'Outfit',
    displayWeight: '600',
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
    /**
     * The harvest kg figures on the estimate card (Figma, Nov 10): the big
     * yield range in Momo Trust Display, the small values beside the bars in
     * Momo Trust Sans. Each name is a file in android/app/src/main/assets/fonts,
     * so set no fontWeight beside them.
     */
    figureFamily: 'MomoTrustDisplay-Regular',
    figureSmallFamily: 'MomoTrustSans-Bold',
    figureSmallHeavyFamily: 'MomoTrustSans-ExtraBold',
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
 * The type scale as ready-made text styles. Everything is Outfit; headlines,
 * large titles and the big figures are its SemiBold, and the figures use
 * tabular digits so stacked numbers line up.
 */
export const TEXT_STYLES = {
    headline: { fontFamily: TYPOGRAPHY.displayFamily, fontWeight: TYPOGRAPHY.displayWeight, fontSize: 26, lineHeight: 34 },
    titleLarge: { fontFamily: TYPOGRAPHY.displayFamily, fontWeight: TYPOGRAPHY.displayWeight, fontSize: 22, lineHeight: 29 },
    titleMedium: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 18, lineHeight: 24, fontWeight: TYPOGRAPHY.weights.large },
    titleSmall: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 16, lineHeight: 24, fontWeight: TYPOGRAPHY.weights.large },
    body: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 14, lineHeight: 20, fontWeight: TYPOGRAPHY.weights.regular },
    bodyLarge: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 16, lineHeight: 24, fontWeight: TYPOGRAPHY.weights.regular },
    labelLarge: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 16, lineHeight: 24, fontWeight: TYPOGRAPHY.weights.large },
    labelMedium: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 14, lineHeight: 20, fontWeight: TYPOGRAPHY.weights.large },
    labelSmall: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 13, lineHeight: 18, fontWeight: TYPOGRAPHY.weights.large },
    tag: { fontFamily: TYPOGRAPHY.fontFamily, fontSize: 16, lineHeight: 21, fontWeight: TYPOGRAPHY.weights.bold, letterSpacing: 0.3 },
    tagLarge: { fontFamily: TYPOGRAPHY.displayFamily, fontWeight: TYPOGRAPHY.displayWeight, fontSize: 22, lineHeight: 29 },
    figure: { fontFamily: TYPOGRAPHY.displayFamily, fontWeight: TYPOGRAPHY.displayWeight, fontSize: 30, lineHeight: 38, fontVariant: ['tabular-nums'] },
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
    disabledOpacity: 0.7,   // How far an unavailable control is dimmed: white on the dimmed green stays 3.8:1 (was 3.0 at 0.6; QA C-list)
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