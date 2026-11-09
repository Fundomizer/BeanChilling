import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import { COLORS } from '../../styles/theme';
import { asyncStateStyles } from '../../styles/common/asyncStateStyle';
import LoadingCards from './LoadingCards';

interface AsyncStateProps {
    loading: boolean;
    error?: string | null;
    onRetry?: () => void;
    /**
     * True when content is already on screen. Suppresses the spinner during a
     * refresh so the view does not blank out under the user.
     */
    hasData?: boolean;
    /** Lets a caller reserve space so the layout does not jump. */
    style?: StyleProp<ViewStyle>;
    /**
     * What loading looks like: card shapes for a page of cards (the default),
     * or a spinner for a small spot such as the profile header.
     */
    placeholder?: 'cards' | 'spinner';
    children: ReactNode;
}

/**
 * Renders the loading, error and loaded states for an async view.
 *
 * Every screen that fetches needs the same three states; this keeps the
 * spinner, the message and the retry affordance defined once.
 */
export default function AsyncState({
    loading,
    error = null,
    onRetry,
    hasData = false,
    style,
    placeholder = 'cards',
    children,
}: AsyncStateProps) {
    if (loading && !hasData) {
        if (placeholder === 'cards') {
            return (
                <View style={style}>
                    <LoadingCards />
                </View>
            )
        }
        return (
            <View style={[asyncStateStyles.block, style]}>
                <ActivityIndicator color={COLORS.brandText} />
            </View>
        )
    }

    if (error) {
        return (
            <View style={[asyncStateStyles.block, style]}>
                <Text style={asyncStateStyles.message}>{error}</Text>
                {onRetry && (
                    <Pressable onPress={onRetry} hitSlop={12} accessibilityRole="button">
                        <Text style={asyncStateStyles.retry}>Try again</Text>
                    </Pressable>
                )}
            </View>
        )
    }

    return <>{children}</>
}
