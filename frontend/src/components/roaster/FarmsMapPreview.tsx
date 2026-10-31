import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useMapStyle } from '../../hooks/useMapStyle';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../../styles/theme';
import { Farm } from '../../types/FarmTypes';
import { frameCoordinates } from '../../utils/mapFraming';
import { farmsWithLabels, toLabelFarms } from '../../utils/farmLabelLayout';
import Map from '../farm/Map';
import FarmPinMarker from './FarmPinMarker';

const CARD_HEIGHT = 176
// y clears the "View map" pill along the bottom edge
const PIN_MARGIN = { x: 110, y: 64 }

interface FarmsMapPreviewProps {
    farms: Farm[];
    onViewMap: () => void;
}

/**
 * The map card at the top of Coffee farms: every farm as a pin, on a map that
 * cannot be moved. Tapping anywhere opens the full farm map.
 */
export default function FarmsMapPreview({ farms, onViewMap }: FarmsMapPreviewProps) {
    const { mapStyle } = useMapStyle()
    const { width, fontScale } = useWindowDimensions()
    const located = farms.filter((farm) => farm.coordinates)
    // The card spans the screen less its gutters; the margins keep a pin's
    // label (centred on the farm) inside the card
    const { centre, zoom } = frameCoordinates(
        located.map((farm) => farm.coordinates as [number, number]),
        { width: width - 2 * RD_SHAPE.gutter, height: CARD_HEIGHT },
        PIN_MARGIN,
        12,
    )
    const labelled = farmsWithLabels(toLabelFarms(located), zoom, null, fontScale)
    const drawOrder = [...located].sort((x, y) => Number(labelled.has(x.id)) - Number(labelled.has(y.id)))

    return (
        <Pressable
            onPress={onViewMap}
            style={styles.card}
            accessibilityRole="button"
            accessibilityLabel="View map of all farms"
        >
            {centre && (
                <View style={StyleSheet.absoluteFill} pointerEvents="none">
                    <Map mapStyle={mapStyle} centre={centre} zoom={zoom} minZoom={0} interactive={false}>
                        {drawOrder.map((farm) => (
                            <FarmPinMarker
                                key={farm.id}
                                coordinate={farm.coordinates as [number, number]}
                                name={farm.name}
                                code={farm.code}
                                compact={!labelled.has(farm.id)}
                            />
                        ))}
                    </Map>
                </View>
            )}
            <View style={styles.viewMap} pointerEvents="none">
                <MaterialDesignIcons name="map-outline" size={18} color={COLORS.rdOnPrimaryContainer} />
                <Text style={styles.viewMapLabel}>View map</Text>
            </View>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    card: {
        height: CARD_HEIGHT,
        borderRadius: RD_SHAPE.card,
        overflow: 'hidden',
        backgroundColor: COLORS.rdContainerHigh,
    },
    viewMap: {
        position: 'absolute',
        right: 12,
        bottom: 12,
        height: 40,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 16,
        borderRadius: RD_SHAPE.pill,
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    viewMapLabel: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdOnPrimaryContainer,
    },
})
