import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Button } from 'react-native-paper';

export interface FarmMapFooterProps {
    treeCount: number;
    arabicaCount: number;
    robustaCount: number;
    onEditTrees?: () => void;
}

export default function FarmMapFooter({
    treeCount,
    arabicaCount,
    robustaCount,
    onEditTrees,
}: FarmMapFooterProps) {
    return (
        <View style={styles.footer}>
            <View style={styles.statsRow}>
                <View style={styles.statItem}>
                    <Text style={styles.statValueNeutral}>{treeCount}</Text>
                    <Text style={styles.statLabel}>Trees</Text>
                </View>

                <View style={styles.statDivider} />

                <View style={styles.statItem}>
                    <Text style={styles.statValueArabica}>{arabicaCount} A</Text>
                    <Text style={styles.statLabel}>Arabica</Text>
                </View>

                <View style={styles.statDivider} />

                <View style={styles.statItem}>
                    <Text style={styles.statValueRobusta}>{robustaCount} R</Text>
                    <Text style={styles.statLabel}>Robusta</Text>
                </View>

                <Button
                    mode="contained"
                    onPress={onEditTrees}
                    style={styles.editButton}
                    contentStyle={styles.editButtonContent}
                    labelStyle={styles.editButtonLabel}
                >
                    Edit Trees
                </Button>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({ // TODO move this to a different stylesheet
    footer: {
        backgroundColor: '#FBF8F2',
        borderTopWidth: 1,
        borderTopColor: '#EAE3D4',
        paddingVertical: 14,
        paddingHorizontal: 18,
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    statItem: {
        alignItems: 'flex-start',
        marginRight: 14,
    },
    statDivider: {
        width: 1,
        height: 28,
        backgroundColor: '#EAE3D4',
        marginRight: 14,
    },
    statValueNeutral: {
        fontSize: 17,
        fontWeight: '700',
        color: '#2E2B26',
    },
    statValueArabica: {
        fontSize: 17,
        fontWeight: '700',
        color: '#4C7A57',
    },
    statValueRobusta: {
        fontSize: 17,
        fontWeight: '700',
        color: '#B5651D',
    },
    statLabel: {
        fontSize: 10,
        color: '#A39D8C',
        letterSpacing: 0.2,
    },
    editButton: {
        marginLeft: 'auto',
        borderRadius: 24,
        backgroundColor: '#7A3B36',
    },
    editButtonContent: {
        paddingVertical: 2,
        paddingHorizontal: 4,
    },
    editButtonLabel: {
        color: '#FFFFFF',
        fontSize: 13,
        fontWeight: '600',
    },
});