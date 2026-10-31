import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES, READABLE_COLUMN } from '../theme';

/** Profile (Figma "Profile"): the person on the shell band, then one card of rows. */
export const profileScreenStyles = StyleSheet.create({
    content: {
        ...READABLE_COLUMN,
        paddingBottom: 32,
    },
    hero: {
        alignItems: 'center',
        gap: 8,
        paddingTop: 24,
        paddingBottom: 32,
        backgroundColor: COLORS.rdShell,
    },
    heroError: {
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: RD_SHAPE.gutter,
    },
    heroRetry: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
    },
    name: {
        ...TEXT_STYLES.titleLarge,
        fontWeight: '700',
        color: COLORS.rdText,
        marginTop: 8,
    },
    menu: {
        marginHorizontal: RD_SHAPE.gutter,
        marginTop: 16,
    },
    row: {
        minHeight: 64,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    rowText: {
        flex: 1,
    },
    pressed: {
        backgroundColor: COLORS.rdContainerHigh,
    },
})
