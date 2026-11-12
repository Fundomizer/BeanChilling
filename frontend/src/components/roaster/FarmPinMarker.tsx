import { MarkerView } from '@maplibre/maplibre-react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { Pressable, StyleSheet, Text } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../../styles/theme';
import { codeTail } from '../../utils/codeTail';
import { COMPACT_PIN_SIZE } from '../../utils/farmLabelLayout';

interface FarmPinMarkerProps {
    coordinate: [number, number];
    name: string;
    code?: string;
    /** Leave out on a map that only shows where farms are. */
    onPress?: () => void;
    /** The farm picked on the map (Figma "Farm selected"): a filled brown pill. */
    selected?: boolean;
    /**
     * Just the pin, no name: its label would cover a nearby farm's
     * (utils/farmLabelLayout.ts). Tapping it picks the farm like the label does.
     */
    compact?: boolean;
    /** The farm's tree count after its name ("Oval Farm 120", Home, Figma 580:6). */
    count?: string | number;
    /** The signed-in owner's own farm: a leaf outline and a home pin, so it stands apart from the others. */
    own?: boolean;
}

/** A farm on the roaster's farm maps: a white pill reading "Farm name · CODE". */
export default function FarmPinMarker({ coordinate, name, code, onPress, selected = false, compact = false, own = false, count }: FarmPinMarkerProps) {
    return (
        <MarkerView coordinate={coordinate}>
            <Pressable
                onPress={onPress}
                disabled={!onPress}
                pointerEvents={onPress ? 'auto' : 'none'}
                // The pin alone is small; the slop keeps it an easy tap
                hitSlop={compact ? 10 : undefined}
                style={[compact ? styles.compact : styles.pill, own && styles.pillOwn, selected && styles.pillSelected]}
                accessibilityRole={onPress ? 'button' : undefined}
                accessibilityLabel={`${code ? `${name}, ${code}` : name}${own ? ', your farm' : ''}`}
            >
                <MaterialDesignIcons name={own ? 'home-map-marker' : 'map-marker'} size={16} color={selected ? COLORS.rdOnPrimary : COLORS.rdPrimary} />
                {!compact && (
                    // One line, at most 240dp and 1.4x the system font: at font
                    // size 2.0 a long name ran off the screen (QA 2026-11-09, U7).
                    <Text style={[styles.label, selected && styles.labelSelected]} numberOfLines={1} maxFontSizeMultiplier={1.4}>
                        {name}
                        {code ? <Text style={[styles.code, selected && styles.codeSelected]}>{codeTail(code)}</Text> : null}
                        {count !== undefined && count !== '' ? <Text style={[styles.code, selected && styles.codeSelected]}>{`  ${count}`}</Text> : null}
                    </Text>
                )}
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
    compact: {
        width: COMPACT_PIN_SIZE,
        height: COMPACT_PIN_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: COMPACT_PIN_SIZE / 2,
        backgroundColor: COLORS.rdCard,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
        elevation: 2,
    },
    // The owner's own farm among the others: a leaf outline
    pillOwn: {
        borderWidth: 2,
        borderColor: COLORS.rdPrimary,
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
        maxWidth: 240,
        color: COLORS.rdText,
    },
    code: {
        fontWeight: '400',
        color: COLORS.rdCodeGrey,
    },
})
