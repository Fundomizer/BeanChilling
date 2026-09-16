import { Text, View } from 'react-native';
import { FarmYield } from '../../types/HarvestTypes';
import { yieldBarStyles } from '../../styles/harvest/yieldBarStyle';

interface YieldBarProps {
    item: FarmYield;
    /** The largest total on screen; the bar is drawn relative to it. */
    max: number;
    /** Bar colour, chosen by the caller so each farm reads distinctly. */
    color: string;
}

/**
 * One farm's total, with a bar sized against the biggest farm.
 *
 * The share is worked out here rather than sent by the backend, because it only
 * means anything relative to the other rows currently on screen.
 */
export default function YieldBar({ item, max, color }: YieldBarProps) {
    const share = max > 0 ? Math.max(0.04, item.amount / max) : 0

    return (
        <View style={yieldBarStyles.row}>
            <View style={yieldBarStyles.labelRow}>
                <Text style={yieldBarStyles.name} numberOfLines={1}>
                    {item.farmName}
                </Text>
                <Text style={yieldBarStyles.total}>{item.total}</Text>
            </View>

            <View style={yieldBarStyles.track}>
                <View
                    style={[
                        yieldBarStyles.fill,
                        { width: `${share * 100}%`, backgroundColor: color },
                    ]}
                />
            </View>
        </View>
    )
}
