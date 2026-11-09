import { MarkerView } from '@maplibre/maplibre-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { CoffeeTree } from '../../types/GISTypes';
import { treeMarkerStyles } from '../../styles/farm/treeMarkerStyle';
import { treePinLabel } from '../../utils/treeDisplayId';

export const VARIETY_LETTER: Record<CoffeeTree['coffeeType'], string> = {
    arabica: 'A',
    robusta: 'R',
};

type TreeMarkerProps = {
    coffeeTree: CoffeeTree;
    /** roaster is the redesign's larger pin, numbered "A1" / "R3". */
    variant?: 'default' | 'roaster';
    /** The tree picked on the map (Figma "Tree selected"): ringed in dark. */
    selected?: boolean;
}

/** Only draws the pin: Map.tsx works out which pin a tap meant from the map's own tap. */
function TreeMarker({ coffeeTree, variant = 'default', selected = false }: TreeMarkerProps) {
    const robusta = coffeeTree.coffeeType === 'robusta';

    if (variant === 'roaster') {
        const label = treePinLabel(coffeeTree);
        const pin = (
            <View pointerEvents="none" style={[treeMarkerStyles.roasterPin, robusta && treeMarkerStyles.roasterPinRobusta]}>
                <Text
                    numberOfLines={1}
                    // The pin is a fixed 36dp circle, so its number stays at the
                    // size that fits it rather than growing into "A…" with the
                    // system font
                    maxFontSizeMultiplier={1}
                    style={[
                        treeMarkerStyles.roasterLabel,
                        robusta && treeMarkerStyles.roasterLabelRobusta,
                        // "A128" only fits the 36dp pin a size down
                        label.length > 3 && treeMarkerStyles.roasterLabelLong,
                    ]}
                >
                    {label}
                </Text>
            </View>
        );
        // The ring only wraps the picked pin: a wrapper that stretched would
        // move every pin's centre, which is where MarkerView anchors it
        return (
            <MarkerView coordinate={coffeeTree.coordinates}>
                {selected ? <View pointerEvents="none" style={treeMarkerStyles.selectedRing}>{pin}</View> : pin}
            </MarkerView>
        );
    }

    return (
        <MarkerView
            coordinate={coffeeTree.coordinates}
        >
            <View
                // A pin that handles its own touches hides them from the map, and
                // the map's tap is what tells Map.tsx which tree was tapped
                pointerEvents="none"
                // Dashed amber while it's only saved on the phone, so a tree that
                // isn't on the server yet can't pass for one that is
                style={[
                    treeMarkerStyles.pin,
                    robusta && treeMarkerStyles.pinRobusta,
                    coffeeTree.syncState && treeMarkerStyles.pinPending,
                ]}
            >
                <Text style={[treeMarkerStyles.label, robusta && treeMarkerStyles.labelRobusta]}>
                    {VARIETY_LETTER[coffeeTree.coffeeType]}
                </Text>
            </View>
        </MarkerView>
    );
}

// Memoised: the map re-renders on every selection and sheet change, and a farm
// can have hundreds of pins. A pin only redraws when its own tree changes.
export default React.memo(TreeMarker, (before, after) =>
    before.selected === after.selected
    && before.variant === after.variant
    && before.coffeeTree.id === after.coffeeTree.id
    && before.coffeeTree.coffeeType === after.coffeeTree.coffeeType
    && before.coffeeTree.syncState === after.coffeeTree.syncState
    && before.coffeeTree.displayId === after.coffeeTree.displayId
    && before.coffeeTree.coordinates[0] === after.coffeeTree.coordinates[0]
    && before.coffeeTree.coordinates[1] === after.coffeeTree.coordinates[1],
);
