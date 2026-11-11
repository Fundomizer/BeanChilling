import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../theme';

/** The roaster's map screens (Figma "Map · Roaster" and the all-farms map). */
export const guestMapStyles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: COLORS.rdSurface,
    },
    mapArea: {
        flex: 1,
        backgroundColor: COLORS.rdContainerHigh,
    },
    loading: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    styleToggle: {
        position: 'absolute',
        top: 16,
        right: 16,
    },
    showAll: {
        position: 'absolute',
        top: 16,
        left: 16,
    },
    // The picked farm's card (Figma "Map · Farm selected")
    farmSheet: {
        paddingHorizontal: RD_SHAPE.gutter,
        paddingTop: 8,
        paddingBottom: 16,
        gap: 12,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        backgroundColor: COLORS.rdCard,
        marginTop: -24,
    },
    // "Your farm" / "Another owner's farm" above the card on the all-farms map
    sheetTag: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdPrimary,
        marginBottom: 4,
    },
    sheetHandle: {
        alignSelf: 'center',
        width: 32,
        height: 4,
        borderRadius: 2,
        backgroundColor: COLORS.rdBorderSubtle,
    },
    scanFab: {
        position: 'absolute',
        right: 16,
        bottom: 16,
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        borderRadius: RD_SHAPE.card,
        backgroundColor: COLORS.rdPrimary,
        elevation: 3,
    },
    scanFabLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdOnPrimary,
    },
})
