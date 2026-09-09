import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import { COLORS } from '../../styles/theme';
import { asyncStateStyles } from '../../styles/common/asyncStateStyle';

interface AsyncStateProps {
    loading: boolean;
    error?: string | null;
    onRetry?: () => void;
    /**
     * True when content is already on screen. Suppresses the spinner during a
     * refresh so the view does not blank out under the user.
     */
    hasData?: boolean;
    /** Cream surfaces use dark text, the navy weather panel uses light. */
    tone?: 'onLight' | 'onDark';
    /** Lets a caller reserve space so the layout does not jump. */
    style?: StyleProp<ViewStyle>;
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
    tone = 'onLight',
    style,
    children,
}: AsyncStateProps) {
    const textStyle = tone === 'onDark' ? asyncStateStyles.textOnDark : asyncStateStyles.textOnLight
    const linkStyle = tone === 'onDark' ? asyncStateStyles.retryOnDark : asyncStateStyles.retryOnLight

    if (loading && !hasData) {
        return (
            <View style={[asyncStateStyles.block, style]}>
                <ActivityIndicator color={tone === 'onDark' ? COLORS.onWeatherPanel : COLORS.brandText} />
            </View>
        )
    }

    if (error) {
        return (
            <View style={[asyncStateStyles.block, style]}>
                <Text style={[asyncStateStyles.message, textStyle]}>{error}</Text>
                {onRetry && (
                    <Pressable onPress={onRetry} hitSlop={8} accessibilityRole="button">
                        <Text style={[asyncStateStyles.retry, linkStyle]}>Try again</Text>
                    </Pressable>
                )}
            </View>
        )
    }

    return <>{children}</>
}
