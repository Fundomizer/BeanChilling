import { Text, View } from 'react-native';
import { VARIETY_LETTER } from './TreeMarker';
import { CoffeeTree } from '../../types/GISTypes';
import { treeMarkerStyles } from '../../styles/farm/treeMarkerStyle';
import { mapLegendStyles as styles } from '../../styles/farm/mapLegendStyle';

const ROWS: { variety: CoffeeTree['coffeeType']; label: string }[] = [
    { variety: 'arabica', label: 'Arabica' },
    { variety: 'robusta', label: 'Robusta' },
];

type MapLegendProps = {
    trees: CoffeeTree[];
};

/**
 * Explains the tree pins, listing only the varieties on the map; the badges
 * reuse the pin styles so the key can't drift from the map.
 */
export default function MapLegend({ trees }: MapLegendProps) {
    const onMap = new Set(trees.map((tree) => tree.coffeeType));
    const rows = ROWS.filter(({ variety }) => onMap.has(variety));
    if (rows.length === 0) return null;

    return (
        <View
            style={styles.card}
            pointerEvents="none"
            accessible
            accessibilityLabel={rows.map(({ variety, label }) => `${VARIETY_LETTER[variety]} is ${label}`).join(', ')}
        >
            <Text style={styles.heading}>LEGEND</Text>
            {rows.map(({ variety, label }) => {
                const robusta = variety === 'robusta';
                return (
                    <View key={variety} style={styles.row}>
                        <View style={[treeMarkerStyles.pin, robusta && treeMarkerStyles.pinRobusta, styles.badge]}>
                            <Text style={[treeMarkerStyles.label, robusta && treeMarkerStyles.labelRobusta, styles.badgeLetter]}>
                                {VARIETY_LETTER[variety]}
                            </Text>
                        </View>
                        <Text style={styles.label}>{label}</Text>
                    </View>
                );
            })}
        </View>
    );
}
