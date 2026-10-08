import { StyleSheet } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme';

export const scannerScreenStyles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    // flexGrow rather than flex: short content is still centred, but content
    // taller than the screen scrolls instead of being clipped at both ends
    body: {
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        paddingHorizontal: SPACING.screen.horizontal,
        paddingVertical: 24,
    },
    title: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.medium,
        color: COLORS.brandText,
    },
    caption: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.mutedText,
        textAlign: 'center',
    },
    preview: {
        width: 220,
        height: 220,
        borderRadius: 12,
    },
    resultCard: {
        alignItems: 'center',
        gap: 4,
        backgroundColor: COLORS.surface,
        borderRadius: 12,
        paddingVertical: SPACING.screen.horizontal,
        paddingHorizontal: SPACING.screen.horizontal,
        width: '100%',
    },
    resultVariety: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.large,
        color: COLORS.brandText,
    },
    varietyChoiceRow: {
        flexDirection: 'row',
        gap: 8,
    },
    errorText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.negative,
        textAlign: 'center',
    },
    disclaimerText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.negative,
        textAlign: 'center',
    },
    // Quieter than the notice above: it's reference detail, not a warning
    modelDetails: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.mutedText,
        textAlign: 'left',
    },
    nextSteps: {
        alignSelf: 'stretch',
        gap: 10,
    },
})
