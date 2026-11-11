import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES, READABLE_COLUMN } from '../theme';

/** The owner's scanner (Figma "Scanner · Capture / Analyzing / Result / Uncertain / Rejected"). */
export const scannerScreenStyles = StyleSheet.create({
    cameraRoot: {
        flex: 1,
        backgroundColor: COLORS.rdSurfaceInverse,
    },
    denied: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        padding: 32,
    },
    deniedText: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextInverse,
        textAlign: 'center',
    },
    body: {
        ...READABLE_COLUMN,
        padding: RD_SHAPE.gutter,
        paddingBottom: 32,
        gap: 12,
    },
    preview: {
        alignSelf: 'center',
        width: 200,
        height: 200,
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: COLORS.rdContainerHigh,
    },
    previewImage: {
        width: '100%',
        height: '100%',
    },
    card: {
        backgroundColor: COLORS.rdCard,
        borderRadius: RD_SHAPE.card,
        padding: 16,
        gap: 12,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    statusLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
    },
    statusDanger: {
        color: COLORS.dangerInk,
    },
    verdict: {
        ...TEXT_STYLES.headline,
        color: COLORS.rdText,
    },
    verdictNote: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    barBlock: {
        gap: 6,
    },
    track: {
        height: 8,
        borderRadius: 4,
        backgroundColor: COLORS.rdContainerHigh,
        overflow: 'hidden',
    },
    fill: {
        height: 8,
        borderRadius: 4,
        backgroundColor: COLORS.rdPrimary,
    },
    // The 80% line on the confidence bar
    thresholdMark: {
        position: 'absolute',
        left: '80%',
        top: -4,
        width: 2,
        height: 16,
        backgroundColor: COLORS.rdText,
    },
    // "Checking the photo...": a band in the middle of the track while it runs
    working: {
        position: 'absolute',
        left: '30%',
        width: '36%',
        height: 8,
        borderRadius: 4,
        backgroundColor: COLORS.rdPrimary,
    },
    // Step 1 is done: the band moves on to step 2
    workingStep2: {
        left: '50%',
    },
    stepRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    stepDone: {
        color: COLORS.rdPrimary,
    },
    barLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    barLabel: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdText,
    },
    rule: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: COLORS.rdBorderSubtle,
    },
    choiceRow: {
        flexDirection: 'row',
        gap: 8,
    },
    choice: {
        flex: 1,
        minHeight: 40,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        borderRadius: RD_SHAPE.chip,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
    },
    choiceSelected: {
        borderWidth: 0,
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    choiceLabel: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdOnPrimaryContainer,
    },
    subhead: {
        ...TEXT_STYLES.titleSmall,
        color: COLORS.rdText,
    },
    subheadNote: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdTextSecondary,
    },
    link: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
    },
    // Full-width pill buttons under the card (Figma update, Nov 10): grey
    // Cancel while the photo is checked, brown "Add tree anyway" on a rejected leaf
    cancelButton: {
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.rdButtonQuiet,
    },
    cancelLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdText,
    },
    anywayButton: {
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.rdEstimate,
    },
    anywayLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdOnPrimary,
    },
    buttonPressed: {
        opacity: 0.85,
    },
    footerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 24,
    },
    errorText: {
        ...TEXT_STYLES.body,
        color: COLORS.dangerInk,
        textAlign: 'center',
    },
    // A failed add, just above the fixed action bar
    barError: {
        paddingHorizontal: 16,
        paddingTop: 8,
    },
})
