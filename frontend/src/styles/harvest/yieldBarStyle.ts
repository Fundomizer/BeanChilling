import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const yieldBarStyles = StyleSheet.create({
    row: {
        gap: 8,
        marginBottom: 16,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
    },
    name: {
        flex: 1,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.brandText,
    },
    total: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.brandText,
    },
    track: {
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
        backgroundColor: COLORS.divider,
    },
    fill: {
        height: '100%',
        borderRadius: 4,
        backgroundColor: COLORS.accentGreen,
    },
})
