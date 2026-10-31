import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES, WIDE_COLUMN } from '../theme';

/** My farms (Figma "Farms · Farm Owner"). */
export const farmScreenStyles = StyleSheet.create({
    body: {
        ...WIDE_COLUMN,
        padding: RD_SHAPE.gutter,
        // Room for the last card to scroll clear of "Add farm"
        paddingBottom: 96,
        gap: 12,
    },
    // Extended FAB: 56dp, radius 16, sitting above the tab bar
    fab: {
        position: 'absolute',
        right: RD_SHAPE.gutter,
        bottom: 16,
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingLeft: 16,
        paddingRight: 20,
        borderRadius: RD_SHAPE.card,
        backgroundColor: COLORS.rdPrimary,
        shadowColor: '#2B1A12',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
        elevation: 3,
    },
    fabLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdOnPrimary,
    },
})
