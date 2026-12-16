import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import VarietyPin from './VarietyPin';
import { CoffeeTree } from '../../types/GISTypes';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../../styles/theme';
import { treeIdLabel, treePinLabel } from '../../utils/treeDisplayId';
import { aiGuessLine, aiPick, canQuickConfirm, varietyName } from '../../utils/treesToConfirm';

export type RowState =
    | { kind: 'idle' }
    | { kind: 'busy' }
    /** Just confirmed on this screen: shows the result with Undo */
    | { kind: 'done'; after: CoffeeTree; codeChanged: boolean }

/**
 * Unconfirmed tree row (Figma 667:1750). At 70% or more the AI's pick is one
 * tap ("It's Arabica"); below that Choose opens the Confirm sheet. Once
 * confirmed the row stays, tinted, saying what happened, with Undo (user
 * control and freedom). Tapping the row opens the tree.
 */
export default function UnconfirmedTreeRow({ tree, state, onOpen, onQuickConfirm, onChoose, onUndo }: {
    tree: CoffeeTree
    state: RowState
    onOpen: () => void
    onQuickConfirm: () => void
    onChoose: () => void
    onUndo: () => void
}) {
    const code = treeIdLabel(tree) ?? treePinLabel(tree)

    if (state.kind === 'done') {
        const after = state.after
        const result = `Confirmed as ${varietyName(after.coffeeType)}${state.codeChanged && after.displayId ? ` · new code ${after.displayId}` : ''}`
        return (
            <View style={[styles.row, styles.rowDone]}>
                <Pressable onPress={onOpen} style={styles.main} accessibilityRole="button" accessibilityLabel={`${after.displayId ?? code}, ${result}. Open tree`}>
                    <VarietyPin label={treePinLabel(after)} variety={after.coffeeType} confirmed />
                    <View style={styles.text}>
                        <Text style={styles.code} numberOfLines={1}>{after.displayId ?? code}</Text>
                        <Text style={styles.done} numberOfLines={2}>{result}</Text>
                    </View>
                </Pressable>
                <Pressable onPress={onUndo} style={styles.undo} accessibilityRole="button" accessibilityLabel={`Undo confirming ${after.displayId ?? code}`} hitSlop={4}>
                    <Text style={styles.undoLabel}>Undo</Text>
                </Pressable>
            </View>
        )
    }

    const pick = aiPick(tree)
    const quick = canQuickConfirm(tree)
    const guess = aiGuessLine(tree)
    return (
        <View style={styles.row}>
            <Pressable onPress={onOpen} style={styles.main} accessibilityRole="button" accessibilityLabel={`${code}, ${guess}. Open tree`}>
                <VarietyPin label={treePinLabel(tree)} variety={tree.coffeeType} arabicaPct={tree.aiArabicaPct} confirmed={false} />
                <View style={styles.text}>
                    <Text style={styles.code} numberOfLines={1}>{code}</Text>
                    <Text style={styles.guess} numberOfLines={1}>{guess}</Text>
                </View>
            </Pressable>
            {state.kind === 'busy' ? (
                <View style={styles.busy}><ActivityIndicator color={COLORS.rdPrimary} /></View>
            ) : quick && pick ? (
                <Pressable
                    onPress={onQuickConfirm}
                    style={({ pressed }) => [styles.quick, pressed && styles.pressed]}
                    accessibilityRole="button"
                    accessibilityLabel={`Confirm ${code} as ${varietyName(pick.variety)}`}
                >
                    <MaterialDesignIcons name="check" size={18} color={COLORS.rdPrimary} />
                    <Text style={styles.actionLabel}>{`It's ${varietyName(pick.variety)}`}</Text>
                </Pressable>
            ) : (
                <Pressable
                    onPress={onChoose}
                    style={({ pressed }) => [styles.choose, pressed && styles.pressed]}
                    accessibilityRole="button"
                    accessibilityLabel={`Choose the variety of ${code}`}
                >
                    <Text style={styles.actionLabel}>Choose</Text>
                    <MaterialDesignIcons name="chevron-right" size={18} color={COLORS.rdPrimary} />
                </Pressable>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingLeft: 12,
        paddingRight: 8,
        paddingVertical: 8,
        backgroundColor: COLORS.rdCard,
    },
    rowDone: {
        backgroundColor: COLORS.rdArabicaContainer,
    },
    main: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 48,
    },
    text: {
        flex: 1,
        gap: 2,
    },
    code: {
        ...TEXT_STYLES.titleSmall,
        lineHeight: 21,
        color: COLORS.rdText,
    },
    guess: {
        ...TEXT_STYLES.body,
        fontSize: 13,
        lineHeight: 17,
        color: COLORS.rdTextSecondary,
    },
    done: {
        ...TEXT_STYLES.body,
        fontSize: 13,
        lineHeight: 17,
        color: COLORS.rdPrimary,
    },
    quick: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        height: 44,
        paddingHorizontal: 14,
        borderRadius: RD_SHAPE.pill,
        backgroundColor: COLORS.rdArabicaContainer,
    },
    choose: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        height: 44,
        paddingLeft: 14,
        paddingRight: 8,
        borderRadius: RD_SHAPE.pill,
        borderWidth: 1.5,
        borderColor: COLORS.rdPrimary,
    },
    pressed: {
        opacity: 0.7,
    },
    actionLabel: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdPrimary,
    },
    busy: {
        width: 64,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    undo: {
        height: 44,
        paddingHorizontal: 14,
        justifyContent: 'center',
    },
    undoLabel: {
        ...TEXT_STYLES.labelMedium,
        fontSize: 15,
        color: COLORS.rdPrimary,
    },
})
