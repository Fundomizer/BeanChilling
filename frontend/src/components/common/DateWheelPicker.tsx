import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import ActionButton from './ActionButton';
import { COLORS, RD_SHAPE, TEXT_STYLES, TYPOGRAPHY } from '../../styles/theme';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';

/**
 * A scroll-wheel date picker (Figma redesign "Month and year picker"): users
 * asked to pick a specific year, and the phone's calendar hides the year
 * behind its header. Month and Year columns, plus Day in 'day' mode. Any
 * year back to 1990; days and months after today are greyed out and can't
 * be chosen.
 */

export const EARLIEST_WHEEL_YEAR = 1990
const ROW = 44
const VISIBLE = 5
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export type WheelValue = { year: number; month: number; day: number }

function daysIn(year: number, month: number): number {
    return new Date(year, month + 1, 0).getDate()
}

function Wheel({ items, index, onChange, disabled, label }: {
    items: string[]; index: number; onChange: (index: number) => void; disabled: (index: number) => boolean; label: string
}) {
    const ref = useRef<ScrollViewInstance>(null)
    useEffect(() => {
        ref.current?.scrollTo({ y: index * ROW, animated: false })
    }, [index, items.length])

    function settle(event: NativeSyntheticEvent<NativeScrollEvent>) {
        const next = Math.max(0, Math.min(items.length - 1, Math.round(event.nativeEvent.contentOffset.y / ROW)))
        onChange(next)
    }

    return (
        <View style={styles.column}>
            <Text style={styles.columnLabel}>{label}</Text>
            <View style={styles.wheel}>
                <View pointerEvents="none" style={styles.selection} />
                <ScrollView
                    ref={ref}
                    showsVerticalScrollIndicator={false}
                    snapToInterval={ROW}
                    decelerationRate="fast"
                    onMomentumScrollEnd={settle}
                    onScrollEndDrag={(event) => {
                        // A slow drag ends without momentum
                        if (!event.nativeEvent.velocity || Math.abs(event.nativeEvent.velocity.y) < 0.05) settle(event)
                    }}
                    contentContainerStyle={{ paddingVertical: ROW * Math.floor(VISIBLE / 2) }}
                    accessibilityRole="adjustable"
                    accessibilityLabel={`${label}, ${items[index]}`}
                    accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                    onAccessibilityAction={(event) => {
                        const step = event.nativeEvent.actionName === 'increment' ? 1 : -1
                        onChange(Math.max(0, Math.min(items.length - 1, index + step)))
                    }}
                >
                    {items.map((item, i) => (
                        <Pressable key={`${item}-${i}`} onPress={() => onChange(i)} style={styles.row} importantForAccessibility="no">
                            <Text style={[styles.item, i === index && styles.itemSelected, disabled(i) && styles.itemDisabled]}>{item}</Text>
                        </Pressable>
                    ))}
                </ScrollView>
            </View>
        </View>
    )
}

export default function DateWheelPicker({ visible, title, mode = 'month', value, onCancel, onConfirm }: {
    visible: boolean
    title: string
    /** 'month': month and year only; 'day': day, month and year */
    mode?: 'month' | 'day'
    value: WheelValue | null
    onCancel: () => void
    onConfirm: (value: WheelValue) => void
}) {
    const bottomSpace = useBottomSafeSpace()
    const now = new Date()
    const today = { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() }
    const years = useMemo(() => {
        const list: number[] = []
        for (let y = EARLIEST_WHEEL_YEAR; y <= today.year; y++) list.push(y)
        return list
    }, [today.year])

    const [picked, setPicked] = useState<WheelValue>(value ?? today)
    useEffect(() => {
        if (visible) setPicked(value ?? today)
        // Only when the picker opens
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible])

    const monthInFuture = (month: number, year = picked.year) => year === today.year && month > today.month
    const dayInFuture = (day: number) => picked.year === today.year && picked.month === today.month && day > today.day
    const future = monthInFuture(picked.month) || (mode === 'day' && dayInFuture(picked.day))
    const dayCount = daysIn(picked.year, picked.month)

    function set(next: Partial<WheelValue>) {
        setPicked((current) => {
            const merged = { ...current, ...next }
            merged.day = Math.min(merged.day, daysIn(merged.year, merged.month))
            return merged
        })
    }

    const confirmLabel = mode === 'day'
        ? `Use ${MONTHS[picked.month]} ${picked.day}, ${picked.year}`
        : `Use ${MONTHS[picked.month]} ${picked.year}`

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
            <Pressable style={styles.scrim} onPress={onCancel} accessibilityLabel="Close" />
            <View style={[styles.sheet, { paddingBottom: 16 + bottomSpace }]}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.hint}>Scroll up or down to pick</Text>
                <View style={styles.columns}>
                    {mode === 'day' && (
                        <Wheel
                            label="Day"
                            items={Array.from({ length: dayCount }, (_, i) => String(i + 1))}
                            index={picked.day - 1}
                            onChange={(i) => set({ day: i + 1 })}
                            disabled={(i) => dayInFuture(i + 1)}
                        />
                    )}
                    <Wheel label="Month" items={MONTHS} index={picked.month} onChange={(i) => set({ month: i })} disabled={(i) => monthInFuture(i)} />
                    <Wheel label="Year" items={years.map(String)} index={years.indexOf(picked.year)} onChange={(i) => set({ year: years[i] })} disabled={() => false} />
                </View>
                <Text style={[styles.note, future && styles.noteError]}>
                    {future
                        ? `${mode === 'day' ? 'That day' : LONG_MONTHS[picked.month]} hasn't happened yet. Pick today or earlier.`
                        : `Years go back to ${EARLIEST_WHEEL_YEAR}. Dates after today are greyed out.`}
                </Text>
                <View style={styles.buttons}>
                    <View style={styles.button}><ActionButton label="Cancel" tone="brandOutline" shape="pill" height={48} onPress={onCancel} /></View>
                    <View style={styles.button}><ActionButton label={confirmLabel} tone="brand" shape="pill" height={48} disabled={future} onPress={() => onConfirm(picked)} /></View>
                </View>
            </View>
        </Modal>
    )
}

const styles = StyleSheet.create({
    scrim: {
        flex: 1,
        backgroundColor: 'rgba(23, 35, 28, 0.5)',
    },
    sheet: {
        paddingHorizontal: RD_SHAPE.gutter,
        paddingTop: 20,
        gap: 8,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        backgroundColor: COLORS.rdSurface,
    },
    title: {
        fontFamily: TYPOGRAPHY.displayFamily,
        fontWeight: TYPOGRAPHY.displayWeight,
        fontSize: 22,
        lineHeight: 30,
        color: COLORS.rdText,
    },
    hint: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    columns: {
        flexDirection: 'row',
        gap: 8,
    },
    column: {
        flex: 1,
        gap: 4,
    },
    columnLabel: {
        ...TEXT_STYLES.labelMedium,
        textAlign: 'center',
        color: COLORS.rdTextSecondary,
    },
    wheel: {
        height: ROW * VISIBLE,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: COLORS.rdContainerHigh,
    },
    selection: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: ROW * Math.floor(VISIBLE / 2),
        height: ROW,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: COLORS.rdPrimary,
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    row: {
        height: ROW,
        alignItems: 'center',
        justifyContent: 'center',
    },
    item: {
        ...TEXT_STYLES.body,
        fontSize: 18,
        color: COLORS.rdTextSecondary,
    },
    itemSelected: {
        fontWeight: TYPOGRAPHY.weights.large,
        fontSize: 20,
        color: COLORS.rdText,
    },
    itemDisabled: {
        opacity: 0.35,
    },
    note: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    noteError: {
        color: COLORS.dangerInk,
    },
    buttons: {
        flexDirection: 'row',
        gap: 8,
        paddingTop: 4,
    },
    button: {
        flex: 1,
    },
})
