import { StyleSheet } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme';

export const screenHeaderStyles = StyleSheet.create({
    container: {
        height: 71,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: SPACING.screen.horizontal,
    },
    // Absolute so the title stays centred regardless of slot widths
    title: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        textAlign: 'center',
        textAlignVertical: 'center',
        lineHeight: 71,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.title,
        color: COLORS.brandText,
    },
    // In-flow variant: sits beside the leading control, sized to its text
    titleLeft: {
        position: 'relative',
        left: undefined,
        right: undefined,
        top: undefined,
        bottom: undefined,
        flexShrink: 1,
        textAlign: 'left',
        fontFamily: TYPOGRAPHY.displayFamily,
    },
    slot: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    // The leading slot hugs its control when the title sits beside it
    slotLead: {
        flex: 0,
    },
    slotEnd: {
        justifyContent: 'flex-end',
    },
    divider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: COLORS.divider,
    },
})
