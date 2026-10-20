import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { Pressable } from 'react-native';
import { swipeHintArrowStyles as styles } from '../../styles/farm/swipeHintArrowStyle';

interface SwipeHintArrowProps {
    /** The side the other photo is on. */
    side: 'left' | 'right';
    /** Which photo tapping goes to, for screen readers ("tree" / "leaf"). */
    target: string;
    onPress: () => void;
}

/**
 * Shows that a photo can be swiped to the next one, and goes there when
 * tapped for anyone who doesn't swipe. Used on Tree Details and in the
 * full-size viewer.
 */
export default function SwipeHintArrow({ side, target, onPress }: SwipeHintArrowProps) {
    return (
        <Pressable
            onPress={onPress}
            style={[styles.arrow, side === 'left' ? styles.left : styles.right]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Show the ${target} photo`}
        >
            <MaterialDesignIcons
                name={(side === 'left' ? 'chevron-left' : 'chevron-right') as never}
                size={26}
                color="rgba(255, 255, 255, 0.9)"
            />
        </Pressable>
    );
}
