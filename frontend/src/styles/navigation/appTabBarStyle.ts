import { StyleSheet } from 'react-native';
import { COLORS, TEXT_STYLES } from '../theme';

const SCAN_SIZE = 64
// How far the Scan button rises above the bar's top edge
const SCAN_LIFT = 20

/**
 * The owner's bottom bar (Figma "Navigation bar"): 80dp on the container
 * tone, a tinted pill behind the active tab's icon, and the raised Scan
 * button in the middle.
 *
 * The bottom band includes the space where the device's home indicator sits, so
 * the bar pads itself by the bottom safe-area inset rather than stacking on it.
 */
export const appTabBarStyles = StyleSheet.create({
    bar: {
        flexDirection: 'row',
        backgroundColor: COLORS.rdContainer,
        paddingTop: 12,
    },
    barShort: {
        paddingTop: 6,
    },
    tab: {
        flex: 1,
        alignItems: 'center',
    },
    item: {
        alignItems: 'center',
        gap: 4,
        paddingBottom: 12,
    },
    itemShort: {
        paddingBottom: 6,
    },
    indicator: {
        width: 64,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    indicatorActive: {
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    label: {
        ...TEXT_STYLES.labelSmall,
        fontWeight: '500',
        letterSpacing: 0.2,
        color: COLORS.rdTextSecondary,
    },
    labelActive: {
        fontWeight: '600',
        color: COLORS.rdText,
    },
    // Raised: drawn up out of the bar, ringed in the bar's colour so it reads
    // as cut out of it
    scanButton: {
        width: SCAN_SIZE,
        height: SCAN_SIZE,
        borderRadius: SCAN_SIZE / 2,
        // Rises SCAN_LIFT above the bar; the 32dp left inside it matches an
        // icon pill, so the Scan label lines up with the others
        marginTop: -(SCAN_LIFT + 12),
        borderWidth: 4,
        borderColor: COLORS.rdContainer,
        backgroundColor: COLORS.rdPrimary,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#2B1A12',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 4,
    },
})
