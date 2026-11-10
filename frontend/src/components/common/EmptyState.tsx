import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { COLORS, TEXT_STYLES } from '../../styles/theme';

export interface EmptyStateAction {
    label: string
    onPress: () => void
}

interface EmptyStateProps {
    /** What is missing, said plainly: "No harvests recorded yet" */
    title: string
    /** What fills it, or why it's empty */
    detail?: string
    /** A tally of how far along something is, such as seasons toward an estimate */
    progress?: { done: number; total: number; label: string }
    /** The next step: one or two link rows under a hairline */
    actions?: EmptyStateAction[]
    /** Inside a card the body is padded; in a ledger row it isn't */
    padded?: boolean
    /** A larger title where the empty state is the screen's bold moment */
    titleStyle?: StyleProp<TextStyle>
    children?: ReactNode
}

/**
 * The tally behind a waiting figure: one segment per step, leaf for the
 * ones done, parchment for the ones still to come.
 */
export function ProgressTally({ done, total, label }: { done: number; total: number; label: string }) {
    return (
        <View style={styles.tally} accessible accessibilityLabel={label}>
            <View style={styles.segments}>
                {Array.from({ length: total }, (_, index) => (
                    <View key={index} testID={index < done ? 'tally-done' : 'tally-todo'} style={[styles.segment, index < done && styles.segmentDone]} />
                ))}
            </View>
            <Text style={styles.tallyLabel}>{label}</Text>
        </View>
    )
}

/**
 * The one empty state the app uses (farm ledger): what's missing as a title,
 * what fills it underneath, and the action that fills it, so an empty slot
 * is never a dead end.
 */
export default function EmptyState({ title, detail, progress, actions, padded = true, titleStyle, children }: EmptyStateProps) {
    return (
        <View>
            <View style={[styles.body, padded && styles.bodyPadded]}>
                <Text style={[roasterStyles.titleSmall, titleStyle]}>{title}</Text>
                {progress && <ProgressTally {...progress} />}
                {detail ? <Text style={roasterStyles.bodySecondary}>{detail}</Text> : null}
                {children}
            </View>
            {actions?.map((action) => (
                <Pressable
                    key={action.label}
                    onPress={action.onPress}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.link, !padded && styles.linkFlush, pressed && styles.linkPressed]}
                >
                    <Text style={styles.linkLabel}>{action.label}</Text>
                    <MaterialDesignIcons name="chevron-right" size={24} color={COLORS.rdPrimary} />
                </Pressable>
            ))}
        </View>
    )
}

const styles = StyleSheet.create({
    body: {
        gap: 8,
    },
    bodyPadded: {
        padding: 16,
    },
    tally: {
        gap: 4,
        paddingVertical: 4,
    },
    segments: {
        flexDirection: 'row',
        gap: 4,
    },
    segment: {
        flex: 1,
        height: 8,
        borderRadius: 4,
        backgroundColor: COLORS.rdContainerHigh,
    },
    segmentDone: {
        backgroundColor: COLORS.rdPrimary,
    },
    tallyLabel: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdText,
    },
    link: {
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: COLORS.rdBorderSubtle,
    },
    linkFlush: {
        paddingHorizontal: 0,
    },
    linkPressed: {
        backgroundColor: COLORS.rdContainerHigh,
    },
    linkLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdPrimary,
    },
})
