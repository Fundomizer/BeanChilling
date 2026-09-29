import { StyleSheet } from 'react-native';

/**
 * The MapView is the only thing here that needs a style - pins and the
 * camera are positioned by MapLibre itself, not by this stylesheet.
 */
export const mapViewStyles = StyleSheet.create({
    mapView: {
        flex: 1,
        // Without this, content near the edge (tile labels, our own pin
        // markers) can render past the MapView's own box into whatever
        // sibling view sits above/below it (e.g. a search bar) instead of
        // being clipped -- RN's default is visible overflow, unlike a plain
        // Android View.
        overflow: 'hidden',
    },
})
