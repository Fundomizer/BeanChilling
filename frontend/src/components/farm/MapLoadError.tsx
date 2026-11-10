import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../../styles/theme';

/**
 * Said over a tree map when its trees didn't load. Without it a failed load
 * looked like a farm with no trees (QA C-list).
 */
export default function MapLoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
    return (
        <View style={styles.card} accessibilityRole="alert" accessibilityLiveRegion="polite">
            <Text style={styles.message}>{message}</Text>
            <Pressable onPress={onRetry} style={styles.retry} accessibilityRole="button" accessibilityLabel="Try again">
                <Text style={styles.retryLabel}>Try again</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        position: 'absolute',
        top: 72,
        left: RD_SHAPE.gutter,
        right: RD_SHAPE.gutter,
        padding: 16,
        gap: 8,
        borderRadius: RD_SHAPE.card,
        backgroundColor: COLORS.rdCard,
        borderWidth: 1,
        borderColor: COLORS.dangerBorder,
        elevation: 3,
    },
    message: {
        ...TEXT_STYLES.body,
        color: COLORS.rdText,
    },
    retry: {
        alignSelf: 'flex-start',
        minHeight: 48,
        justifyContent: 'center',
    },
    retryLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
        textDecorationLine: 'underline',
    },
});
