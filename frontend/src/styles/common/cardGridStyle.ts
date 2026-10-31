import { StyleSheet } from 'react-native';

export const cardGridStyles = StyleSheet.create({
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    // Two per row: just under half, so the 12dp gap fits between them
    cell: {
        flexBasis: '48%',
        flexGrow: 1,
        maxWidth: '50%',
    },
})
