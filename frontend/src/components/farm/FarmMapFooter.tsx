import React from 'react';
import { Text, View } from 'react-native';
import { Button } from 'react-native-paper';
import { COLORS } from '../../styles/theme';
import { farmMapFooterStyles } from '../../styles/farm/farmMapFooterStyle';

export interface FarmMapFooterProps {
    treeCount: number;
    arabicaCount: number;
    robustaCount: number;
    // Optional: MapScreen doesn't pass this today, so the button currently
    // no-ops there until a caller wires it up.
    onEditTrees?: () => void;
}

export default function FarmMapFooter({
    treeCount,
    arabicaCount,
    robustaCount,
    onEditTrees,
}: FarmMapFooterProps) {
    // The three headline figures, tinted the way FarmCard's STATS array
    // tints its variety counts - the total stays in the body colour.
    const stats: { value: string; label: string; tint?: string }[] = [
        { value: `${treeCount}`, label: 'Trees' },
        { value: `${arabicaCount} A`, label: 'Arabica', tint: COLORS.arabicaGreen },
        { value: `${robustaCount} R`, label: 'Robusta', tint: COLORS.amber },
    ];

    return (
        <View style={farmMapFooterStyles.footer}>
            <View style={farmMapFooterStyles.statsRow}>
                {stats.map((stat, index) => (
                    <React.Fragment key={stat.label}>
                        {index > 0 && <View style={farmMapFooterStyles.statDivider} />}
                        <View style={farmMapFooterStyles.statItem}>
                            <Text
                                style={[
                                    farmMapFooterStyles.statValue,
                                    stat.tint ? { color: stat.tint } : null,
                                ]}
                            >
                                {stat.value}
                            </Text>
                            <Text style={farmMapFooterStyles.statLabel}>{stat.label}</Text>
                        </View>
                    </React.Fragment>
                ))}

                <Button
                    mode="contained"
                    onPress={onEditTrees}
                    style={farmMapFooterStyles.editButton}
                    contentStyle={farmMapFooterStyles.editButtonContent}
                    labelStyle={farmMapFooterStyles.editButtonLabel}
                >
                    Edit Trees
                </Button>
            </View>
        </View>
    );
}
