import { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import HamburgerIcon from './HamburgerIcon';
import { COLORS } from '../../styles/theme';
import { screenHeaderStyles } from '../../styles/common/screenHeaderStyle';

type ScreenHeaderLeft = 'menu' | 'back' | 'none'

interface ScreenHeaderProps {
    title: string;
    /** Menu opens the drawer, back pops the stack, none leaves the slot empty. */
    left?: ScreenHeaderLeft;
    onLeftPress?: () => void;
    /**
     * Free slot for the trailing control. Different screens put different
     * things here: a notification bell, an Export button, a settings cog.
     */
    right?: ReactNode;
}

/**
 * The header shared by every screen in the app.
 *
 * The title is absolutely positioned so it stays optically centred no matter
 * how wide the left and right slots are.
 */
export default function ScreenHeader({ title, left = 'menu', onLeftPress, right }: ScreenHeaderProps) {
    return (
        <View>
            <View style={screenHeaderStyles.container}>
                <Text style={screenHeaderStyles.title} numberOfLines={1}>
                    {title}
                </Text>

                <View style={screenHeaderStyles.slot}>
                    {left !== 'none' && (
                        <Pressable
                            onPress={onLeftPress}
                            hitSlop={12}
                            accessibilityRole="button"
                            accessibilityLabel={left === 'menu' ? 'Open menu' : 'Go back'}
                        >
                            {left === 'menu' ? (
                                <HamburgerIcon />
                            ) : (
                                <MaterialDesignIcons
                                    name="chevron-left"
                                    size={28}
                                    color={COLORS.brandText}
                                />
                            )}
                        </Pressable>
                    )}
                </View>

                <View style={[screenHeaderStyles.slot, screenHeaderStyles.slotEnd]}>{right}</View>
            </View>
            <View style={screenHeaderStyles.divider} />
        </View>
    )
}
