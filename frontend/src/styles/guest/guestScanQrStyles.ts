import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../theme';

const VIEWFINDER = 240
const CORNER = 40

/** The roaster's QR scanner (Figma "ScanQr · Roaster"). */
export const guestScanQrStyles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: COLORS.rdSurfaceInverse,
    },
    cameraArea: {
        flex: 1,
        backgroundColor: COLORS.rdSurfaceInverse,
        alignItems: 'center',
        justifyContent: 'center',
    },
    hintChip: {
        position: 'absolute',
        top: 16,
        left: RD_SHAPE.gutter,
        right: RD_SHAPE.gutter,
        alignSelf: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
    },
    hintLabel: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdTextInverse,
        backgroundColor: COLORS.rdHintChip,
        borderRadius: RD_SHAPE.pill,
        overflow: 'hidden',
        paddingHorizontal: 16,
        paddingVertical: 8,
        textAlign: 'center',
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
    controls: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 32,
    },
    roundButton: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.rdCameraButton,
    },
})
