import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { loadingCardsStyles as styles } from '../../styles/common/loadingCardsStyle';

/**
 * Grey card shapes that gently pulse while a screen's content loads: the
 * page takes its shape at once instead of showing a lone spinner, so it
 * feels quicker and nothing jumps when the content arrives.
 */
export default function LoadingCards({ count = 3 }: { count?: number }) {
    const pulse = useRef(new Animated.Value(0.5)).current
    const reducedMotion = useReducedMotion()

    useEffect(() => {
        if (reducedMotion) { pulse.setValue(0.7); return undefined }
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
                Animated.timing(pulse, { toValue: 0.5, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
            ]),
        )
        loop.start()
        return () => loop.stop()
    }, [pulse, reducedMotion])

    return (
        <View style={styles.stack} accessible accessibilityRole="progressbar" accessibilityLabel="Loading">
            {Array.from({ length: count }, (_, index) => (
                <Animated.View key={index} style={[styles.card, { opacity: pulse }]}>
                    <View style={[styles.line, styles.lineTitle]} />
                    <View style={styles.line} />
                    <View style={[styles.line, styles.lineShort]} />
                </Animated.View>
            ))}
        </View>
    )
}
