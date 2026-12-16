import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { COLORS, TEXT_STYLES } from '../../styles/theme';

/**
 * Row · trees to confirm (Figma 667:2645) on the Farms tab. Shown only while
 * some trees still have only an AI guess (visibility of system status); the
 * whole row opens Trees to confirm.
 */
export default function TreesToConfirmRow({ count, onPress }: { count: number; onPress: () => void }) {
    const title = `${count} ${count === 1 ? 'tree' : 'trees'} to confirm`
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`${title}. Only an AI guess so far. Review`}
        >
            <MaterialDesignIcons name="help-circle-outline" size={22} color={COLORS.rdWarningInk} />
            <View style={styles.text}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.detail}>Only an AI guess so far. Confirm when you know.</Text>
            </View>
            <View style={styles.action}>
                <Text style={styles.actionLabel}>Review</Text>
                <MaterialDesignIcons name="chevron-right" size={20} color={COLORS.rdPrimary} />
            </View>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingLeft: 14,
        paddingRight: 8,
        paddingVertical: 10,
        borderRadius: 14,
        backgroundColor: COLORS.rdWarningContainer,
    },
    pressed: {
        opacity: 0.8,
    },
    text: {
        flex: 1,
        gap: 2,
    },
    title: {
        ...TEXT_STYLES.labelMedium,
        fontSize: 15,
        color: COLORS.rdText,
    },
    detail: {
        ...TEXT_STYLES.body,
        fontSize: 13,
        lineHeight: 17,
        color: COLORS.rdTextSecondary,
    },
    action: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        height: 44,
        paddingLeft: 10,
    },
    actionLabel: {
        ...TEXT_STYLES.labelMedium,
        fontSize: 15,
        color: COLORS.rdPrimary,
    },
})
