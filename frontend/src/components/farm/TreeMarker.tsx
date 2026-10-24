import { MarkerView } from '@maplibre/maplibre-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { CoffeeTree } from '../../types/GISTypes';
import { treeMarkerStyles } from '../../styles/farm/treeMarkerStyle';

export const VARIETY_LETTER: Record<CoffeeTree['coffeeType'], string> = {
    arabica: 'A',
    robusta: 'R',
};

type TreeMarkerProps = {
    coffeeTree: CoffeeTree;
}

/** Only draws the pin: Map.tsx works out which pin a tap meant from the map's own tap. */
export default function TreeMarker({ coffeeTree }: TreeMarkerProps) {
    const robusta = coffeeTree.coffeeType === 'robusta';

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
