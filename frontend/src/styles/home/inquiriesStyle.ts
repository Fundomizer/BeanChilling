import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES, READABLE_COLUMN } from '../theme';

export const inquiriesStyles = StyleSheet.create({
    body: {
        ...READABLE_COLUMN,
        padding: RD_SHAPE.gutter,
        gap: 16,
    },
    empty: {
        alignItems: 'center',
        gap: 8,
        padding: 24,
    },
    center: {
        textAlign: 'center',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        padding: 16,
        minHeight: 72,
    },
    pressed: {
        backgroundColor: COLORS.rdContainerHigh,
    },
    dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginTop: 7,
        backgroundColor: COLORS.rdPrimary,
    },
    dotRead: {
        backgroundColor: 'transparent',
    },
    text: {
        flex: 1,
        gap: 2,
    },
    unread: {
        fontWeight: '700',
    },
    meta: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdTextSecondary,
    },
    details: {
        paddingHorizontal: 16,
        paddingLeft: 38,
        paddingBottom: 8,
        gap: 2,
    },
    contactLabel: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdTextSecondary,
    },
    contact: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
    },
    delete: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    deleteLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.dangerInk,
    },
})
