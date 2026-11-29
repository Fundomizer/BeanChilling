import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { COLORS, TYPOGRAPHY } from '../../styles/theme';

const BOX = 48
const PIN = 36
const RING = 5
const RADIUS = (PIN - RING) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/**
 * Tree pin · variety (blended), Figma 660:5166.
 * - AI guess: a ring split in two colours, the green share being the AI's
 *   Arabica %, the brown the rest, starting at 12 o'clock. A split ring rather
 *   than one blended colour, because a 70/30 mix of green and brown turns
 *   olive and can't be read back as a number.
 * - Confirmed by the owner: solid variety colour with a check.
 * - No leaf scan and not confirmed: dashed grey.
 * Colour is never the only cue: the shape and the letter carry it too.
 */
export default function VarietyPin({ label, variety, arabicaPct, confirmed }: {
    label: string
    variety: 'arabica' | 'robusta'
    /** The AI's Arabica share (0-100); null without a scan */
    arabicaPct?: number | null
    confirmed: boolean
}) {
    const color = variety === 'robusta' ? COLORS.rdRobusta : COLORS.rdArabica

    if (confirmed) {
        return (
            <View style={styles.box} importantForAccessibility="no-hide-descendants">
                <View style={[styles.solid, { backgroundColor: color }]}>
                    <Text style={styles.solidLabel}>{label}</Text>
                </View>
                <View style={[styles.check, { borderColor: color }]}>
                    <MaterialDesignIcons name="check" size={12} color={color} />
                </View>
            </View>
        )
    }

    const scanned = arabicaPct != null
    const arabicaLength = scanned ? (CIRCUMFERENCE * Math.max(0, Math.min(100, arabicaPct))) / 100 : 0
    return (
        <View style={styles.box} importantForAccessibility="no-hide-descendants">
            <Svg width={PIN} height={PIN} style={styles.ring}>
                <Circle cx={PIN / 2} cy={PIN / 2} r={RADIUS + RING / 2} fill={COLORS.rdCard} />
                {scanned ? (
                    <>
                        <Circle cx={PIN / 2} cy={PIN / 2} r={RADIUS} stroke={COLORS.rdRobusta} strokeWidth={RING} fill="none" />
                        <Circle
                            cx={PIN / 2}
                            cy={PIN / 2}
                            r={RADIUS}
                            stroke={COLORS.rdArabica}
                            strokeWidth={RING}
                            fill="none"
                            strokeDasharray={`${arabicaLength} ${CIRCUMFERENCE}`}
                            // Start at 12 o'clock and run clockwise
                            transform={`rotate(-90 ${PIN / 2} ${PIN / 2})`}
                        />
                    </>
                ) : (
                    <Circle cx={PIN / 2} cy={PIN / 2} r={RADIUS} stroke={COLORS.rdTextSecondary} strokeWidth={2} strokeDasharray="4 3" fill="none" />
                )}
            </Svg>
            <Text style={styles.ringLabel}>{label}</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    box: {
        width: BOX,
        height: BOX,
        alignItems: 'center',
        justifyContent: 'center',
    },
    ring: {
        position: 'absolute',
        left: (BOX - PIN) / 2,
        top: (BOX - PIN) / 2,
    },
    ringLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.large,
        fontSize: 14,
        color: COLORS.rdText,
    },
    solid: {
        width: PIN,
        height: PIN,
        borderRadius: PIN / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    solidLabel: {
        fontFamily: TYPOGRAPHY.fontFamily,
        fontWeight: TYPOGRAPHY.weights.large,
        fontSize: 16,
        color: COLORS.rdOnPrimary,
    },
    // The check badge sits on the pin's top-right edge (Figma: 18 px at 30, 0)
    check: {
        position: 'absolute',
        left: 30,
        top: 0,
        width: 18,
        height: 18,
        borderRadius: 9,
        borderWidth: 1.5,
        backgroundColor: COLORS.rdCard,
        alignItems: 'center',
        justifyContent: 'center',
    },
})
