import { MarkerView } from '@maplibre/maplibre-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { CoffeeTree } from '../../types/gisTypes';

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
				style={styles.pin}
			>
				<Text style={styles.label}>
					{
						coffeeTree.name.charAt(0).toUpperCase()
					}
				</Text>
			</Pressable>
		</MarkerView>
	);
}

const styles = StyleSheet.create({ // TODO move this to an external stylesheet later on
	pin: {
		width: 30,
		height: 30,
		borderRadius: 15,
		backgroundColor: '#FFFFFF',
		borderWidth: 2,
		borderColor: '#4C7A57',
		alignItems: 'center',
		justifyContent: 'center',
	},
	label: {
		fontSize: 13,
		fontWeight: '700',
		color: '#4C7A57',
	},
});