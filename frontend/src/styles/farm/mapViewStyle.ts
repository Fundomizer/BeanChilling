import { StyleSheet } from 'react-native';

/**
 * The MapView is the only thing here that needs a style - pins and the
 * camera are positioned by MapLibre itself, not by this stylesheet.
 */
export const mapViewStyles = StyleSheet.create({
    mapView: {
        flex: 1,
    },
})
