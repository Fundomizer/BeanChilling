import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ActionButton from './ActionButton';
import { COLORS, TEXT_STYLES, TYPOGRAPHY } from '../../styles/theme';

export type DialogChoice = {
    label: string
    onPress: () => void
    /** primary: filled; secondary: outlined; danger: red text; quiet: plain text */
    kind?: 'primary' | 'secondary' | 'danger' | 'quiet'
}

/**
 * A dialog with up to three verb buttons (Figma redesign "Leave this tree?",
 * "Go to Home?", "Already saved?"): the safe choice first and filled, the
 * one that loses work last and in red, never a bare OK / Cancel.
 */
export default function ChoiceDialog({ visible, icon, title, message, choices, onDismiss }: {
    visible: boolean
    icon?: string
    title: string
    message: string
    choices: DialogChoice[]
    onDismiss: () => void
}) {
    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
            <View style={styles.scrim}>
                <View style={styles.dialog} accessibilityViewIsModal>
                    {icon && <MaterialDesignIcons name={icon as never} size={24} color={COLORS.rdPrimary} />}
                    <Text style={styles.title} accessibilityRole="header">{title}</Text>
                    <Text style={styles.message}>{message}</Text>
                    {choices.map((choice) => {
                        const kind = choice.kind ?? 'primary'
                        if (kind === 'danger' || kind === 'quiet') {
                            return (
                                <Pressable key={choice.label} onPress={choice.onPress} accessibilityRole="button" style={styles.textButton}>
                                    <Text style={[styles.textLabel, kind === 'danger' && styles.danger]}>{choice.label}</Text>
                                </Pressable>
                            )
                        }
                        return (
                            <ActionButton
                                key={choice.label}
                                label={choice.label}
                                tone={kind === 'primary' ? 'brand' : 'brandOutline'}
                                shape="pill"
                                height={48}
                                onPress={choice.onPress}
                            />
                        )
                    })}
                </View>
            </View>
        </Modal>
    )
}

const styles = StyleSheet.create({
    scrim: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(23, 35, 28, 0.5)' },
    dialog: { gap: 12, padding: 20, borderRadius: 24, backgroundColor: COLORS.rdCard },
    title: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.displayWeight,
        fontSize: 22,
        lineHeight: 30,
        color: COLORS.rdText,
    },
    message: { ...TEXT_STYLES.body, color: COLORS.rdTextSecondary },
    textButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    textLabel: { ...TEXT_STYLES.labelLarge, color: COLORS.rdPrimary },
    danger: { color: COLORS.dangerInk },
})
