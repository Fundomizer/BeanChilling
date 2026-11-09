import { Children, ReactNode } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { actionBarStyles as styles } from '../../styles/common/actionBarStyle';

/** How far the raised Scan button pokes up out of the tab bar (AppTabBar). */
export const TAB_SCAN_RISE = 28

interface ActionBarProps {
    children: ReactNode;
    /** Extra room at the bottom, on a screen with no tab bar under it (the phone's navigation bar). */
    bottomSpace?: number;
    style?: StyleProp<ViewStyle>;
}

/**
 * A screen's main actions, fixed at the bottom so they never scroll out of
 * reach. One or two buttons side by side; the row wraps to one button per
 * line only when their labels no longer fit beside each other (a large font
 * size or a narrow phone), so a short pair stays side by side. The first child
 * is the secondary action, the last the main one, which gets more of the width.
 */
export default function ActionBar({ children, bottomSpace = 0, style }: ActionBarProps) {
    const items = Children.toArray(children).filter(Boolean)
    return (
        <View style={[styles.bar, { paddingBottom: 12 + bottomSpace }, style]}>
            <View style={styles.row}>
                {items.map((child, index) => (
                    <View key={index} style={[styles.cell, items.length > 1 && index === items.length - 1 && styles.primary]}>
                        {child}
                    </View>
                ))}
            </View>
        </View>
    )
}
