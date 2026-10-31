import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TEXT_STYLES } from '../theme';

export const treeTraitsStyles = StyleSheet.create({
    toggle: {
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        backgroundColor: COLORS.rdCard,
        borderWidth: 1,
        borderColor: COLORS.rdBorder,
    },
    toggleText: {
        flex: 1,
        gap: 2,
    },
    toggleLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdText,
    },
    toggleHint: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    fields: {
        marginTop: 8,
    },
})
