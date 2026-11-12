import { StyleSheet, Text, View } from 'react-native';
import { COLORS, TEXT_STYLES } from '../../styles/theme';

/**
 * "Step 1 of 2 · Harvest details" over a segmented bar (Figma redesign):
 * long entries are split into short steps with Next, and this says where
 * the user is and how much is left.
 */
export default function StepProgress({ step, total, label }: { step: number; total: number; label: string }) {
    return (
        <View style={styles.wrap} accessible accessibilityLabel={`Step ${step} of ${total}, ${label}`}>
            <View style={styles.segments}>
                {Array.from({ length: total }, (_, index) => (
                    <View key={index} style={[styles.segment, index < step && styles.segmentDone]} />
                ))}
            </View>
            <Text style={styles.label}>
                <Text style={styles.step}>{`Step ${step} of ${total}`}</Text>
                {`  ·  ${label}`}
            </Text>
        </View>
    )
}

const styles = StyleSheet.create({
    wrap: {
        gap: 6,
        paddingBottom: 4,
    },
    segments: {
        flexDirection: 'row',
        gap: 6,
    },
    segment: {
        flex: 1,
        height: 4,
        borderRadius: 2,
        backgroundColor: COLORS.rdContainerHigh,
    },
    segmentDone: {
        backgroundColor: COLORS.rdPrimary,
    },
    label: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    step: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdPrimary,
    },
})
