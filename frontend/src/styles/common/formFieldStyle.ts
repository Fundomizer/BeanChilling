import { StyleSheet } from 'react-native';
import { COLORS, TEXT_STYLES, TYPOGRAPHY } from '../theme';

export const formFieldStyles = StyleSheet.create({
    field: {
        gap: 8,
        marginBottom: 16,
    },
    label: {
        ...TEXT_STYLES.titleSmall,
        color: COLORS.rdText,
    },
    hint: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
        marginTop: -4,
    },
    // Under the control (Figma's helper text), e.g. where a value came from
    helper: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
        marginTop: -2,
    },
    // "Required" beside the label (Figma form fields), quieter than the label itself
    requiredMark: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdTextSecondary,
    },
    errorRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 6,
    },
    error: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        lineHeight: 20,
        flex: 1,
        color: COLORS.dangerInk,
    },
});
