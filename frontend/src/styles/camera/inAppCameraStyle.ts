import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../theme';

const SHUTTER_SIZE = 72;
const SHUTTER_INNER = SHUTTER_SIZE - 12;
const VIEWFINDER = 240;
const CORNER = 40;

/** The camera (Figma "Viewfinder"): dark ground, chips, corner brackets, three round controls. */
export const inAppCameraStyles = StyleSheet.create({
    root: {
        flex: 1,
        alignSelf: 'stretch',
        backgroundColor: COLORS.rdSurfaceInverse,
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
    topRow: {
        position: 'absolute',
        top: 16,
        left: RD_SHAPE.gutter,
        right: RD_SHAPE.gutter,
        alignItems: 'center',
    },
    closeButton: {
        position: 'absolute',
        left: 0,
        top: -4,
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.rdHintChip,
    },
    chip: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdTextInverse,
        backgroundColor: COLORS.rdHintChip,
        borderRadius: RD_SHAPE.pill,
        overflow: 'hidden',
        paddingHorizontal: 16,
        paddingVertical: 8,
        textAlign: 'center',
    },
    chipNotice: {
        marginBottom: 12,
        marginHorizontal: RD_SHAPE.gutter,
    },
    viewfinder: {
        width: VIEWFINDER,
        height: VIEWFINDER,
    },
    corner: {
        position: 'absolute',
        width: CORNER,
        height: CORNER,
        borderColor: COLORS.rdOnInverseBar,
    },
    cornerTopLeft: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 12 },
    cornerTopRight: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 12 },
    cornerBottomLeft: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 12 },
    cornerBottomRight: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 12 },
    bottom: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
    },
    locationChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 8,
        marginBottom: 32,
        borderRadius: RD_SHAPE.pill,
        backgroundColor: COLORS.rdHintChip,
    },
    locationLabel: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdTextInverse,
    },
    controls: {
        alignSelf: 'stretch',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 40,
    },
    roundButton: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.rdCameraButton,
    },
    roundSpacer: {
        width: 48,
    },
    shutter: {
        width: SHUTTER_SIZE,
        height: SHUTTER_SIZE,
        borderRadius: SHUTTER_SIZE / 2,
        borderWidth: 4,
        borderColor: COLORS.rdTextInverse,
        alignItems: 'center',
        justifyContent: 'center',
    },
    shutterDisabled: {
        opacity: 0.5,
    },
    shutterInner: {
        width: SHUTTER_INNER,
        height: SHUTTER_INNER,
        borderRadius: SHUTTER_INNER / 2,
        backgroundColor: COLORS.rdTextInverse,
    },
});
