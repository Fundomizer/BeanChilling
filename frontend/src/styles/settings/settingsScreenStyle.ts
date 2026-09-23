import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

/**
 * Figma 505:455: the section title sits at x=28 with the switch at the right
 * edge, and the topic bullets are inset to x=44 with labels at x=67.
 */
export const settingsScreenStyles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    content: {
        paddingHorizontal: 28,
        paddingTop: 14,
    },
    sectionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: 49,
    },
    sectionTitle: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.bold,
        fontSize: TYPOGRAPHY.sizes.h2,
        color: COLORS.brandText,
    },
    topics: {
        paddingLeft: 16,
        paddingTop: 6,
        gap: 8,
    },
    topicRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    bullet: {
        width: 9,
        height: 9,
        borderRadius: 5,
        backgroundColor: COLORS.settingsBullet,
    },
    topicLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.h5,
        color: COLORS.settingsTopic,
    },
    // Below here: an alpha-only section, not part of Figma 505:455/644:5768 --
    // see ServerConnectionScreen.tsx.
    alphaSection: {
        marginTop: 32,
        paddingTop: 20,
        borderTopWidth: 1,
        borderTopColor: COLORS.divider,
    },
    alphaSectionLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.settingsTopic,
        marginBottom: 8,
    },
});
