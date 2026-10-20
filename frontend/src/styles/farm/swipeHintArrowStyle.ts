import { StyleSheet } from 'react-native';

const SIZE = 36;

/** A faint round arrow over a photo, pointing at the photo you can swipe to. */
export const swipeHintArrowStyles = StyleSheet.create({
    arrow: {
        position: 'absolute',
        top: '50%',
        marginTop: -SIZE / 2,
        width: SIZE,
        height: SIZE,
        borderRadius: SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        // Dark enough to read on a bright photo, light enough not to cover it
        backgroundColor: 'rgba(0, 0, 0, 0.35)',
    },
    left: {
        left: 10,
    },
    right: {
        right: 10,
    },
});
