import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import VarietyPin from './VarietyPin';
import { CoffeeTree } from '../../types/GISTypes';
import { Farm } from '../../types/FarmTypes';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../../styles/theme';
import { aiPick, aiShare, nextTreeCode, varietyName } from '../../utils/treesToConfirm';

type Variety = CoffeeTree['coffeeType']
const VARIETIES: Variety[] = ['arabica', 'robusta']

/**
 * Bottom sheet · Confirm variety (Figma 662:1794 / 663:1709). Starts on the
 * AI's pick and the button says what will happen ("Confirm as Arabica").
 * Picking the other variety warns first that the tree's code changes and its
 * tag needs reprinting (error prevention). "Not sure, keep the AI guess" is
 * always there (user control and freedom).
 */
export default function ConfirmVarietySheet({ tree, farm, saving, onConfirm, onDismiss }: {
    /** The tree to confirm; null hides the sheet */
    tree: CoffeeTree | null
    farm?: Farm
    saving: boolean
    onConfirm: (variety: Variety) => void
    onDismiss: () => void
}) {
    const insets = useSafeAreaInsets()
    const [picked, setPicked] = useState<Variety>('arabica')

    useEffect(() => {
        if (tree) setPicked(aiPick(tree)?.variety ?? tree.coffeeType)
    }, [tree])

    const pick = tree ? aiPick(tree) : null
    const changes = tree !== null && picked !== tree.coffeeType
    const newCode = changes ? nextTreeCode(farm, picked) : null

    return (
        <Modal visible={tree !== null} transparent animationType="slide" onRequestClose={onDismiss} statusBarTranslucent>
            <Pressable style={styles.scrim} onPress={onDismiss} accessibilityLabel="Close" accessibilityRole="button" />
            {tree && (
                <View style={[styles.sheet, { paddingBottom: 24 + insets.bottom }]} accessibilityViewIsModal>
                    <View style={styles.handle} />
                    <Text style={styles.title} accessibilityRole="header">Which variety is this tree?</Text>
                    <Text style={styles.intro}>
                        {`Confirm only if you know for sure, for example from the cherries or your planting records.${pick ? ` The AI guessed ${pick.pct}% ${varietyName(pick.variety)} from the leaf photo.` : ''}`}
                    </Text>
                    <View style={styles.options} accessibilityRole="radiogroup">
                        {VARIETIES.map((variety) => {
                            const selected = picked === variety
                            const share = aiShare(tree, variety)
                            const isAiPick = pick?.variety === variety
                            return (
                                <Pressable
                                    key={variety}
                                    onPress={() => setPicked(variety)}
                                    style={[styles.option, selected && styles.optionSelected]}
                                    accessibilityRole="radio"
                                    accessibilityState={{ checked: selected }}
                                    accessibilityLabel={`${varietyName(variety)}${share !== null ? `, AI ${share}%` : ''}`}
                                >
                                    <VarietyPin label={variety === 'robusta' ? 'R' : 'A'} variety={variety} confirmed />
                                    <View style={styles.optionText}>
                                        <Text style={styles.optionName}>{varietyName(variety)}</Text>
                                        {share !== null && (
                                            <Text style={styles.optionMeta}>{isAiPick ? `AI: ${share}% sure` : `AI: ${share}%`}</Text>
                                        )}
                                    </View>
                                    <MaterialDesignIcons
                                        name={selected ? 'radiobox-marked' : 'radiobox-blank'}
                                        size={24}
                                        color={selected ? COLORS.rdPrimary : COLORS.rdTextSecondary}
                                    />
                                </Pressable>
                            )
                        })}
                    </View>
                    {changes && (
                        <View style={styles.notice}>
                            <MaterialDesignIcons name="qrcode" size={22} color={COLORS.rdWarningInk} />
                            <View style={styles.noticeText}>
                                <Text style={styles.noticeTitle}>
                                    {newCode && tree.displayId
                                        ? `Its code changes: ${tree.displayId} → ${newCode}`
                                        : `Its code changes to the next ${varietyName(picked)} number`}
                                </Text>
                                <Text style={styles.noticeBody}>
                                    The old tag still scans (it holds the tree's fixed ID), but its printed code will be out of date. Print a new tag after you confirm.
                                </Text>
                            </View>
                        </View>
                    )}
                    <Pressable
                        onPress={() => onConfirm(picked)}
                        disabled={saving}
                        style={({ pressed }) => [styles.confirm, (pressed || saving) && styles.pressed]}
                        accessibilityRole="button"
                        accessibilityState={{ disabled: saving, busy: saving }}
                    >
                        {saving
                            ? <ActivityIndicator color={COLORS.rdOnPrimary} />
                            : <MaterialDesignIcons name="check-decagram-outline" size={20} color={COLORS.rdOnPrimary} />}
                        <Text style={styles.confirmLabel}>{`Confirm as ${varietyName(picked)}`}</Text>
                    </Pressable>
                    <Pressable onPress={onDismiss} style={styles.keep} accessibilityRole="button">
                        <Text style={styles.keepLabel}>Not sure, keep the AI guess</Text>
                    </Pressable>
                </View>
            )}
        </Modal>
    )
}

const styles = StyleSheet.create({
    scrim: {
        ...StyleSheet.absoluteFill,
        backgroundColor: 'rgba(23, 35, 28, 0.5)',
    },
    sheet: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        gap: 16,
        paddingTop: 12,
        paddingHorizontal: 20,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        backgroundColor: COLORS.rdSurface,
    },
    handle: {
        width: 32,
        height: 4,
        borderRadius: 2,
        backgroundColor: COLORS.rdSheetHandle,
    },
    title: {
        ...TEXT_STYLES.titleLarge,
        color: COLORS.rdText,
    },
    intro: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    options: {
        gap: 16,
    },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: COLORS.rdBorderSubtle,
        backgroundColor: COLORS.rdCard,
    },
    optionSelected: {
        borderWidth: 2,
        borderColor: COLORS.rdPrimary,
    },
    optionText: {
        flex: 1,
        gap: 2,
    },
    optionName: {
        ...TEXT_STYLES.titleSmall,
        lineHeight: 21,
        color: COLORS.rdText,
    },
    optionMeta: {
        ...TEXT_STYLES.body,
        fontSize: 13,
        lineHeight: 17,
        color: COLORS.rdTextSecondary,
    },
    notice: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        padding: 12,
        borderRadius: 12,
        backgroundColor: COLORS.rdWarningContainer,
    },
    noticeText: {
        flex: 1,
        gap: 2,
    },
    noticeTitle: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdText,
    },
    noticeBody: {
        ...TEXT_STYLES.body,
        fontSize: 13,
        lineHeight: 17,
        color: COLORS.rdTextSecondary,
    },
    confirm: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        height: 52,
        borderRadius: RD_SHAPE.pill,
        backgroundColor: COLORS.rdPrimary,
    },
    pressed: {
        opacity: 0.8,
    },
    confirmLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdOnPrimary,
    },
    keep: {
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    keepLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
    },
})
