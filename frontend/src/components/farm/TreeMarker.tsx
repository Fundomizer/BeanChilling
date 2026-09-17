import { MarkerView } from '@maplibre/maplibre-react-native';
import React from 'react';
import { Pressable, Text } from 'react-native';
import { CoffeeTree } from '../../types/GISTypes';
import { treeMarkerStyles } from '../../styles/farm/treeMarkerStyle';

type TreeMarkerProps = {
    coffeeTree: CoffeeTree;
    onPress?: () => void;
}

export default function TreeMarker({ coffeeTree, onPress }: TreeMarkerProps) {

    return (
        <MarkerView
            coordinate={coffeeTree.coordinates}
        >
            <Pressable
                onPress={onPress}
                style={treeMarkerStyles.pin}
            >
                <Text style={treeMarkerStyles.label}>
                    {
                        coffeeTree.name.charAt(0).toUpperCase()
                    }
                </Text>
            </Pressable>
        </MarkerView>
    );
}
