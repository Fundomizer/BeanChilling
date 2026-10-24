import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

const SHUTTER_SIZE = 72;
const SHUTTER_INNER = SHUTTER_SIZE - 16;

export const inAppCameraStyles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: COLORS.inkText,
    },
    preview: {
        flex: 1,
    },
    camera: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    hint: {
        position: 'absolute',
        top: 16,
        alignSelf: 'center',
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: COLORS.imageScrim,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.white,
    },
    controls: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 32,
        paddingTop: 20,
        backgroundColor: COLORS.inkText,
    },
    sideButton: {
        width: 72,
        alignItems: 'center',
    },
    sideButtonLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.white,
    },
    shutter: {
        width: SHUTTER_SIZE,
        height: SHUTTER_SIZE,
        borderRadius: SHUTTER_SIZE / 2,
        borderWidth: 4,
        borderColor: COLORS.white,
        alignItems: 'center',
        justifyContent: 'center',
    },
    shutterInner: {
        width: SHUTTER_INNER,
        height: SHUTTER_INNER,
        borderRadius: SHUTTER_INNER / 2,
        backgroundColor: COLORS.white,
    },
    shutterDisabled: {
        opacity: 0.4,
    },
    errorText: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.white,
        textAlign: 'center',
        paddingHorizontal: 32,
        paddingTop: 12,
        backgroundColor: COLORS.inkText,
    },
});
