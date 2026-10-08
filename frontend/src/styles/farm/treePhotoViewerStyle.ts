import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const treePhotoViewerStyles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: '#000000',
    },
    statusStrip: {
        backgroundColor: COLORS.background,
    },
    pager: {
        flex: 1,
    },
    // Stretches to the pager's height, so a photo can use all of it
    page: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    photo: {
        width: '100%',
        height: '100%',
    },
    unavailable: {
        color: COLORS.onTabBar,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        textAlign: 'center',
        paddingHorizontal: 32,
    },
    closeButton: {
        position: 'absolute',
        right: 16,
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.imageScrim,
    },
    caption: {
        position: 'absolute',
        alignSelf: 'center',
        paddingVertical: 6,
        paddingHorizontal: 16,
        borderRadius: 14,
        backgroundColor: COLORS.imageScrim,
    },
    captionText: {
        color: COLORS.onTabBar,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        fontWeight: TYPOGRAPHY.weights.large,
    },
})
