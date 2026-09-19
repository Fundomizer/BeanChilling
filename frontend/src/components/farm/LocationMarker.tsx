import { MarkerView } from '@maplibre/maplibre-react-native';
import { Pressable, Text, View } from 'react-native';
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
            <Pressable style={locationMarkerStyles.marker}>
                <View style={locationMarkerStyles.halo}>
                    <View style={locationMarkerStyles.disc}>
                        <Text style={locationMarkerStyles.glyph}>+</Text>
                    </View>
                </View>

                <View style={locationMarkerStyles.dropLine} />
            </Pressable>
        </MarkerView>
    );
}
