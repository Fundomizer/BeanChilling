import { MarkerView } from '@maplibre/maplibre-react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { Pressable, StyleSheet, Text } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../../styles/theme';

interface FarmPinMarkerProps {
    coordinate: [number, number];
    name: string;
    code?: string;
    /** Leave out on a map that only shows where farms are. */
    onPress?: () => void;
    /** The farm picked on the map (Figma "Farm selected"): a filled brown pill. */
    selected?: boolean;
}

/** A farm on the roaster's farm maps: a white pill reading "Farm name · CODE". */
export default function FarmPinMarker({ coordinate, name, code, onPress, selected = false }: FarmPinMarkerProps) {
    return (
        <MarkerView coordinate={coordinate}>
            <Pressable
                onPress={onPress}
                disabled={!onPress}
                pointerEvents={onPress ? 'auto' : 'none'}
                style={[styles.pill, selected && styles.pillSelected]}
                accessibilityRole={onPress ? 'button' : undefined}
                accessibilityLabel={code ? `${name}, ${code}` : name}
            >
                <MaterialDesignIcons name="map-marker" size={16} color={selected ? COLORS.rdOnPrimary : COLORS.rdPrimary} />
                <Text style={[styles.label, selected && styles.labelSelected]}>
                    {name}
                    {code ? <Text style={[styles.code, selected && styles.codeSelected]}>{` · ${code}`}</Text> : null}
                </Text>
            </Pressable>
        </MarkerView>
    )
}

const styles = StyleSheet.create({
    pill: {
        // Hugs its text; stretched, the pill's centre (the farm) drifts off the label
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingVertical: 4,
        paddingLeft: 6,
        paddingRight: 10,
        borderRadius: RD_SHAPE.pill,
        backgroundColor: COLORS.rdCard,
        // The one shadow in the redesign: a pin has to lift off the map tiles
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
        elevation: 2,
    },
    pillSelected: {
        backgroundColor: COLORS.rdPrimary,
    },
    labelSelected: {
        color: COLORS.rdOnPrimary,
    },
    codeSelected: {
        color: COLORS.rdPrimaryContainer,
    },
    label: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdText,
    },
    code: {
        fontWeight: '400',
        color: COLORS.rdCodeGrey,
    },
})
