import { StyleSheet } from 'react-native';
import { COLORS, TEXT_STYLES } from '../theme';

/** Edit information and Delete account (Figma "Edit Information", "Settings · Delete account"). */
export const profileFormStyles = StyleSheet.create({
    switchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginTop: 8,
    },
    switchLabel: {
        ...TEXT_STYLES.titleSmall,
        flex: 1,
        color: COLORS.rdText,
    },
    switchHint: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
        marginTop: 16,
    },
    card: {
        padding: 24,
        gap: 16,
        borderRadius: 28,
        backgroundColor: COLORS.rdContainerHigh,
        marginBottom: 16,
    },
    cardTitle: {
        ...TEXT_STYLES.titleLarge,
        fontWeight: '700',
        color: COLORS.rdText,
    },
    cardBody: {
        ...TEXT_STYLES.body,
        fontSize: 15,
        lineHeight: 22,
        color: COLORS.rdTextSecondary,
    },
})
