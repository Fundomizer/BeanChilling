import { MarkerView } from '@maplibre/maplibre-react-native';
import { Text, View } from 'react-native';
import { HALO_CENTRE_ANCHOR, locationMarkerStyles } from '../../styles/farm/locationMarkerStyle';

type LocationMarkerProps = {
    coordinate: [number, number];
}

/**
 * Marks the spot the user has chosen, as opposed to a tree that is already
 * there. Anchored so the rings stay centred on the coordinate.
 */
export default function LocationMarker({ coordinate }: LocationMarkerProps) {

    return (
        <MarkerView
            coordinate={coordinate}
            anchor={{ x: 0.5, y: HALO_CENTRE_ANCHOR }}
            allowOverlap
        >
            {/* Not a touch target: a tap on or near the pin should reach the
                map and move the pin there, not be swallowed by its halo */}
            <View style={locationMarkerStyles.marker} pointerEvents="none">
                <View style={locationMarkerStyles.halo}>
                    <View style={locationMarkerStyles.disc}>
                        <Text style={locationMarkerStyles.glyph}>+</Text>
                    </View>
                </View>

                <View style={locationMarkerStyles.dropLine} />
            </View>
        </MarkerView>
    );
}
