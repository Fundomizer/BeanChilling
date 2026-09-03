import { StyleSheet } from 'react-native'
import { COLORS, TYPOGRAPHY } from '../theme'

/**
 * Figma frame 511:64 draws rows full-bleed at ~98dp tall, with a 65dp circular
 * badge inset 16dp and the text column starting at 98dp.
 */
export const listRowStyles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 98,
        paddingVertical: 12,
        paddingHorizontal: 16,
        gap: 16,
        backgroundColor: COLORS.listRow,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.listSeparator,
    },
    leading: {
        width: 65,
        height: 65,
        borderRadius: 33,
        alignItems: 'center',
        justifyContent: 'center',
    },
    image: {
        width: 40,
        height: 40,
    },
    content: {
        flex: 1,
        gap: 3,
    },
    title: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.h5,
        color: COLORS.brandText,
    },
    body: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        lineHeight: 17,
        color: COLORS.brandText,
    },
    meta: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.xSmall,
        color: COLORS.mutedText,
    },
    unreadDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: COLORS.unreadDot,
        alignSelf: 'flex-start',
        marginTop: 18,
    },
})
