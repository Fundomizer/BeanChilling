import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useLabelFreeMapStyle } from '../../hooks/useLabelFreeMapStyle';
import { useMapStyle } from '../../hooks/useMapStyle';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../../styles/theme';
import { Farm } from '../../types/FarmTypes';
import { frameCoordinates } from '../../utils/mapFraming';
import { farmsWithLabels, toLabelFarms } from '../../utils/farmLabelLayout';
import Map from '../farm/Map';
import FarmPinMarker from './FarmPinMarker';

const CARD_HEIGHT = 176
// One farm is one pin: a shorter card is enough, and its pin, in the middle,
// still clears the "View map" pill
const SINGLE_FARM_HEIGHT = 144
// y keeps a pin's label clear of the "View map" pill along the bottom edge,
// with room for a larger font
const PIN_MARGIN = { x: 110, y: 80 }

interface FarmsMapPreviewProps {
    farms: Farm[];
    onViewMap: () => void;
    /** What the pill and TalkBack say; a Home farm card opens that farm's trees */
    viewLabel?: string;
    accessibilityLabel?: string;
}

/**
 * The map card at the top of Coffee farms and My farms: every farm as a pin,
 * on a map that cannot be moved. Tapping anywhere opens the full farm map.
 * The map shows no town or road names, which only got cut off at the edges.
 * Hidden when no farm has a location; says so when the map can't load.
 */
export default function FarmsMapPreview({ farms, onViewMap, viewLabel = 'View map', accessibilityLabel = 'View map of all farms' }: FarmsMapPreviewProps) {
    const { mapStyle } = useMapStyle()
    const { style, failed: styleFailed } = useLabelFreeMapStyle(mapStyle)
    const [tilesFailed, setTilesFailed] = useState(false)
    const { width, fontScale } = useWindowDimensions()
    const located = farms.filter((farm) => farm.coordinates)
    const height = located.length === 1 ? SINGLE_FARM_HEIGHT : CARD_HEIGHT
    // The card spans the screen less its gutters; the margins keep a pin's
    // label (centred on the farm) inside the card
    const { centre, zoom } = frameCoordinates(
        located.map((farm) => farm.coordinates as [number, number]),
        { width: width - 2 * RD_SHAPE.gutter, height },
        PIN_MARGIN,
        12,
    )
    const labelled = farmsWithLabels(toLabelFarms(located), zoom, null, fontScale)
    const drawOrder = [...located].sort((x, y) => Number(labelled.has(x.id)) - Number(labelled.has(y.id)))

    // Nothing to place on a map: no card, rather than an empty one
    if (!centre) return null
    const unavailable = styleFailed || tilesFailed

    return (
        <Pressable
            onPress={onViewMap}
            style={[styles.card, { height }]}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
        >
            {unavailable ? (
                <View style={styles.unavailable} pointerEvents="none">
                    <MaterialDesignIcons name="map-marker-off-outline" size={24} color={COLORS.rdTextSecondary} />
                    <Text style={styles.unavailableText}>Map can't load right now. Check your connection.</Text>
                </View>
            ) : style && (
                <View style={StyleSheet.absoluteFill} pointerEvents="none">
                    <Map
                        mapStyle={{ ...mapStyle, URL: style }}
                        centre={centre}
                        zoom={zoom}
                        minZoom={0}
                        interactive={false}
                        onLoadError={() => setTilesFailed(true)}
                    >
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
                <Text style={styles.viewMapLabel}>{viewLabel}</Text>
            </View>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    card: {
        borderRadius: RD_SHAPE.card,
        overflow: 'hidden',
        backgroundColor: COLORS.rdContainerHigh,
    },
    unavailable: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        // Clear of the "View map" pill
        bottom: 64,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 24,
    },
    unavailableText: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
        textAlign: 'center',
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
