import { MarkerView } from '@maplibre/maplibre-react-native';
import React from 'react';
import { Pressable, Text } from 'react-native';
import { CoffeeTree } from '../../types/GISTypes';
import { treeMarkerStyles } from '../../styles/farm/treeMarkerStyle';

export const VARIETY_LETTER: Record<CoffeeTree['coffeeType'], string> = {
    arabica: 'A',
    robusta: 'R',
};

type TreeMarkerProps = {
    coffeeTree: CoffeeTree;
    onPress?: () => void;
}

export default function TreeMarker({ coffeeTree, onPress }: TreeMarkerProps) {
    const robusta = coffeeTree.coffeeType === 'robusta';

    return (
        <MarkerView
            coordinate={coffeeTree.coordinates}
        >
            <Pressable
                onPress={onPress}
                // A tree the screen doesn't react to (the location picker)
                // shouldn't block taps meant for the map underneath it
                pointerEvents={onPress ? 'auto' : 'none'}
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
            </Pressable>
        </MarkerView>
    );
}
