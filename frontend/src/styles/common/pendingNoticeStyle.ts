import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

/** Amber-edged, like the "waiting to upload" badge it explains. */
export const pendingNoticeStyles = StyleSheet.create({
    box: {
        gap: 10,
        padding: 14,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: COLORS.amber,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        backgroundColor: COLORS.surface,
    },
    problem: {
        borderColor: COLORS.dangerBorder,
        backgroundColor: COLORS.dangerSurface,
    },
    text: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.inkText,
    },
});
