import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../../styles/theme';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { HarvestRecord } from '../../types/HarvestTypes';
import { formatDateTime } from '../../utils/formatHarvestDate';
import { syncBadge } from '../../utils/syncBadge';
import { codeTail } from '../../utils/codeTail';
import { parseKg } from '../../utils/parseKg';

/** "A 60 · R 120" for a record logged per variety, else null. */
export function varietySplit(record: HarvestRecord): string | null {
    const a = parseKg(record.arabicaKg)
    const r = parseKg(record.robustaKg)
    if (!a && !r) return null
    return [a ? `A ${a.toLocaleString()}` : null, r ? `R ${r.toLocaleString()}` : null].filter(Boolean).join(' · ')
}

interface HarvestRecordRowProps {
    record: HarvestRecord;
    /** The farm's code, for "Farm name · SCP-01". */
    farmCode?: string;
    /** Opens the record; with `card` it also shows the edit pencil. */
    onPress?: () => void;
    /** A card of its own (Harvest records) rather than a row in a shared card (Harvest tab). */
    card?: boolean;
    /** Draws the rule above a row that follows another in the same card. */
    rule?: boolean;
}

/**
 * One harvest: its date and farm on the left, the kg in harvest gold on the
 * right (Figma "List row", Leading=Record). Marked while it waits to upload.
 */
export default function HarvestRecordRow({ record, farmCode, onPress, card = false, rule = false }: HarvestRecordRowProps) {
    const badge = syncBadge(record.syncState)
    const split = varietySplit(record)
    const farm = (
        <Text style={card ? styles.farmStrong : roasterStyles.bodySecondary} numberOfLines={2}>
            {record.farmName}
            {farmCode ? <Text style={roasterStyles.codeSuffix}>{codeTail(farmCode)}</Text> : null}
        </Text>
    )
    const date = <Text style={card ? styles.dateSmall : roasterStyles.titleSmall}>{formatDateTime(record.harvestDate, record.harvestTime)}</Text>

    return (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            accessibilityRole="button"
            accessibilityLabel={`${record.farmName}, ${formatDateTime(record.harvestDate, record.harvestTime)}, ${record.quantity} kg${split ? `, ${split}` : ''}`}
            style={({ pressed }) => [
                card ? styles.card : styles.row,
                rule && styles.rule,
                pressed && styles.pressed,
            ]}
        >
            <View style={styles.text}>
                {badge && (
                    <View style={[styles.badge, badge.tone === 'problem' && styles.badgeProblem]}>
                        <MaterialDesignIcons name="cloud-upload-outline" size={16} color={COLORS.rdText} />
                        <Text style={styles.badgeLabel}>{badge.label}</Text>
                    </View>
                )}
                {card ? <>{farm}{date}</> : <>{date}{farm}</>}
                {split && <Text style={styles.split}>{split}</Text>}
            </View>
            <Text
                style={[card ? styles.kgSmall : styles.kg, styles.kgFit]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
            >
                {`${record.quantity} kg`}
            </Text>
            {card && onPress && <MaterialDesignIcons name="chevron-right" size={24} color={COLORS.rdTextSecondary} />}
        </Pressable>
    )
}

const styles = StyleSheet.create({
    row: {
        minHeight: 72,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 16,
        borderRadius: RD_SHAPE.card,
        backgroundColor: COLORS.rdCard,
    },
    rule: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: COLORS.rdBorderSubtle,
    },
    pressed: {
        backgroundColor: COLORS.rdContainerHigh,
    },
    text: {
        flex: 1,
        gap: 2,
    },
    farmStrong: {
        ...TEXT_STYLES.titleSmall,
        fontWeight: '700',
        color: COLORS.rdText,
    },
    dateSmall: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdTextSecondary,
    },
    kg: {
        ...TEXT_STYLES.figure,
        color: COLORS.rdHarvest,
    },
    // A very large figure shrinks to fit instead of pushing the farm name out
    kgFit: {
        flexShrink: 1,
        maxWidth: '45%',
        textAlign: 'right',
    },
    split: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdTextSecondary,
    },
    kgSmall: {
        ...TEXT_STYLES.tagLarge,
        color: COLORS.rdHarvest,
    },
    // "Waiting to upload": a dashed chip, since the record isn't on the server yet
    badge: {
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 2,
        marginBottom: 4,
        borderRadius: RD_SHAPE.chip,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: COLORS.rdBorder,
        backgroundColor: COLORS.rdContainer,
    },
    badgeProblem: {
        borderColor: COLORS.dangerInk,
    },
    badgeLabel: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdText,
    },
})
