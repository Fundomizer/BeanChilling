import { Children, ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { LAYOUT } from '../../styles/theme';
import { cardGridStyles as styles } from '../../styles/common/cardGridStyle';

/** True on a screen wide enough for cards side by side (a tablet, or a phone held sideways). */
export function useTwoColumns(): boolean {
    return useWindowDimensions().width >= LAYOUT.twoColumnsFrom
}

/**
 * Cards in one column on a phone and two on a wider screen, so a tablet
 * doesn't show one stretched card per row.
 */
export default function CardGrid({ children }: { children: ReactNode }) {
    const twoColumns = useTwoColumns()
    // One card alone keeps the full width: a lone half-width card looks unfinished
    if (!twoColumns || Children.count(children) < 2) return <>{children}</>
    return (
        <View style={styles.grid}>
            {Children.map(children, (child) => (child ? <View style={styles.cell}>{child}</View> : null))}
        </View>
    )
}
