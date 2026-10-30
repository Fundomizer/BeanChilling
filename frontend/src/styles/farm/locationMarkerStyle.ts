import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

const HALO_SIZE = 48;
const DISC_SIZE = 28;
const DROP_LINE_HEIGHT = 16;

/**
 * Where the coordinate sits inside the marker: the centre of the halo,
 * measured from the top. MarkerView takes this as a 0-1 fraction, so the
 * rings stay centred on the point while the drop line hangs below it.
 */
export const HALO_CENTRE_ANCHOR = HALO_SIZE / 2 / (HALO_SIZE + DROP_LINE_HEIGHT);

/**
 * The marker for the location the user is placing, drawn as concentric rings
 * around the point: a soft halo, then the disc that carries the glyph.
 *
 * Both golds are already in the palette - the lighter harvest gold fills the
 * disc and the darker amber rims it.
 */
export const locationMarkerStyles = StyleSheet.create({
    marker: {
        alignItems: 'center',
    },
    halo: {
        width: HALO_SIZE,
        height: HALO_SIZE,
        borderRadius: HALO_SIZE / 2,
        backgroundColor: COLORS.rdPrimaryContainer,
        alignItems: 'center',
        justifyContent: 'center',
    },
    disc: {
        width: DISC_SIZE,
        height: DISC_SIZE,
        borderRadius: DISC_SIZE / 2,
        backgroundColor: COLORS.rdPrimary,
        borderWidth: 2,
        borderColor: COLORS.rdPrimary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    glyph: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.sizes.h5,
        fontWeight: TYPOGRAPHY.weights.regular,
        color: COLORS.white,
        // The glyph's line box sits low in the disc without this
        lineHeight: TYPOGRAPHY.sizes.medium,
    },
    dropLine: {
        width: 1.5,
        height: DROP_LINE_HEIGHT,
        backgroundColor: COLORS.rdPrimary,
    },
});
