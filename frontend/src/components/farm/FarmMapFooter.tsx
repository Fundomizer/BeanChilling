import React from 'react';
import { Text, View } from 'react-native';
import { Button } from 'react-native-paper';
import { COLORS } from '../../styles/theme';
import { farmMapFooterStyles } from '../../styles/farm/farmMapFooterStyle';
import { formatHarvestDate, formatLongDate } from '../../utils/formatHarvestDate';
import ActionButton from '../common/ActionButton';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';

export type LatestHarvest = {
    harvestDate: string;
    quantity: string;
    unit: string;
};

export interface FarmMapFooterProps {
    treeCount: number;
    arabicaCount: number;
    robustaCount: number;
    // Optional: MapScreen doesn't pass this today, so the button currently
    // no-ops there until a caller wires it up.
    onTreesPress?: () => void;
    /**
     * Thesis Figure 33 ("Maps (Coffee Roaster Side)"): below the map, a
     * roaster sees the farm's most recent harvest -- date and quantity
     * (selling price was removed on adviser feedback). Figure 13 (the
     * farmer's own Maps screen) has no equivalent, so callers only pass
     * this for a roaster's view.
     */
    latestHarvest?: LatestHarvest | null;
    /** roaster is the redesign's footer: larger figures, a tonal Trees pill. */
    variant?: 'default' | 'roaster';
}

export default function FarmMapFooter({
    treeCount,
    arabicaCount,
    robustaCount,
    onTreesPress,
    latestHarvest,
    variant = 'default',
}: FarmMapFooterProps) {
    // The bar runs to the screen's edge; its Trees button sits above the phone's navigation bar
    const bottomSpace = useBottomSafeSpace();

    if (variant === 'roaster') {
        const figures: { value: string; label: string; tint: string }[] = [
            { value: `${treeCount}`, label: 'Trees', tint: COLORS.rdText },
            { value: `${arabicaCount} A`, label: 'Arabica', tint: COLORS.rdArabica },
            { value: `${robustaCount} R`, label: 'Robusta', tint: COLORS.rdRobusta },
        ];
        return (
            <View style={[farmMapFooterStyles.roasterFooter, { paddingBottom: 12 + bottomSpace }]}>
                <View style={farmMapFooterStyles.statsRow}>
                    {figures.map((figure) => (
                        <View key={figure.label} style={farmMapFooterStyles.roasterStat}>
                            <Text style={[farmMapFooterStyles.roasterValue, { color: figure.tint }]}>{figure.value}</Text>
                            <Text style={farmMapFooterStyles.roasterLabel}>{figure.label}</Text>
                        </View>
                    ))}
                    <View style={farmMapFooterStyles.roasterTrees}>
                        <ActionButton label="Trees" tone="tonal" shape="pill" height={40} onPress={() => onTreesPress?.()} />
                    </View>
                </View>
                {latestHarvest !== undefined && (
                    <View style={farmMapFooterStyles.roasterHarvest}>
                        <Text style={farmMapFooterStyles.roasterHarvestLabel}>Latest recorded harvest</Text>
                        <Text style={farmMapFooterStyles.roasterHarvestValue}>
                            {latestHarvest
                                ? `${formatLongDate(latestHarvest.harvestDate)} · ${latestHarvest.quantity} ${latestHarvest.unit}`
                                : 'No harvests recorded yet'}
                        </Text>
                    </View>
                )}
            </View>
        );
    }
    // The three headline figures, tinted the way FarmCard's STATS array
    // tints its variety counts - the total stays in the body colour.
    const stats: { value: string; label: string; tint?: string }[] = [
        { value: `${treeCount}`, label: 'Trees' },
        { value: `${arabicaCount} A`, label: 'Arabica', tint: COLORS.arabicaGreen },
        { value: `${robustaCount} R`, label: 'Robusta', tint: COLORS.amber },
    ];

    return (
        <View style={[farmMapFooterStyles.footer, { paddingBottom: farmMapFooterStyles.footer.paddingVertical + bottomSpace }]}>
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
                    onPress={onTreesPress}
                    style={farmMapFooterStyles.editButton}
                    contentStyle={farmMapFooterStyles.editButtonContent}
                    labelStyle={farmMapFooterStyles.editButtonLabel}
                >
                    Trees
                </Button>
            </View>

            {latestHarvest !== undefined && (
                <View style={farmMapFooterStyles.harvestRow}>
                    {latestHarvest ? (
                        <>
                            <Text style={farmMapFooterStyles.harvestLabel}>Latest Harvest</Text>
                            <Text style={farmMapFooterStyles.harvestValue}>
                                {formatHarvestDate(latestHarvest.harvestDate)}
                                {'  ·  '}
                                {latestHarvest.quantity} {latestHarvest.unit}
                            </Text>
                        </>
                    ) : (
                        <Text style={farmMapFooterStyles.harvestLabel}>No harvests recorded yet</Text>
                    )}
                </View>
            )}
        </View>
    );
}
