import { ActivityIndicator, Pressable } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { COLORS } from '../../styles/theme';
import { guestFarmDetailsStyle as styles } from '../../styles/guest/guestStyles';

interface DeleteBarActionProps {
    /** What is deleted, for screen readers: "Delete farm". */
    label: string;
    onPress: () => void;
    busy?: boolean;
    disabled?: boolean;
}

/**
 * Delete as a red bin in the top bar: always in reach without scrolling, and
 * far from the Save button at the bottom. The action still confirms first.
 */
export default function DeleteBarAction({ label, onPress, busy = false, disabled = false }: DeleteBarActionProps) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled || busy}
            style={({ pressed }) => [styles.barIconAction, pressed && { opacity: 0.6 }]}
            accessibilityRole="button"
            accessibilityLabel={label}
        >
            {busy
                ? <ActivityIndicator size="small" color={COLORS.dangerInk} />
                : <MaterialDesignIcons name="trash-can-outline" size={24} color={COLORS.dangerInk} />}
        </Pressable>
    )
}
