import { StyleSheet } from 'react-native';
import { COLORS, COMPONENT_STYLES, TYPOGRAPHY } from '../theme';

/**
 * The QR scanner: a header, a camera filling the middle with a square guide
 * drawn over it, and a status line and the "upload an image" alternative
 * underneath.
 */

const FRAME_SIZE = 240;
const GUTTER = 16;

export const scanQrScreenStyles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: COLORS.mapCanvas,
    },
    // Black behind the camera preview so the letterbox never flashes the page colour
    cameraArea: {
        flex: 1,
        backgroundColor: COLORS.inkText,
        alignItems: 'center',
        justifyContent: 'center',
    },
    camera: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    // Purely a guide for where to point the phone -- the camera decodes the
    // whole frame, so a code slightly outside it still reads.
    frameGuide: {
        width: FRAME_SIZE,
        height: FRAME_SIZE,
        borderWidth: 3,
        borderColor: COLORS.white,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        opacity: 0.85,
    },
    messageBox: {
        paddingHorizontal: 32,
    },
    message: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.lead,
        color: COLORS.onTabBar,
        textAlign: 'center',
    },
    footer: {
        paddingHorizontal: GUTTER,
        paddingVertical: 14,
        gap: 12,
        backgroundColor: COLORS.mapCanvas,
        borderTopWidth: 1,
        borderTopColor: COLORS.cardBorder,
    },
    statusBar: {
        minHeight: 24,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    statusText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.mutedInk,
        textAlign: 'center',
    },
    errorText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.body,
        color: COLORS.dangerInk,
        textAlign: 'center',
    },
    uploadButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 12,
        borderRadius: COMPONENT_STYLES.softBorderRadius,
        backgroundColor: COLORS.tintedFill,
    },
    uploadButtonDisabled: {
        opacity: COMPONENT_STYLES.disabledOpacity,
    },
    uploadButtonLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.lead,
        fontWeight: TYPOGRAPHY.weights.large,
        color: COLORS.arabicaGreenDeep,
    },
});
