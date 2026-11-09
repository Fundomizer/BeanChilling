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
    /**
     * center keeps the title optically centred between the slots; left sets it
     * beside the leading control, as the redesigned screens do.
     */
    align?: 'center' | 'left';
    /**
     * appBar is the roaster redesign's 64dp top bar: a back arrow and a
     * left-set title on the page ground, no divider. appBarDark is the same
     * bar on the QR scanner's dark ground.
     */
    variant?: 'default' | 'appBar' | 'appBarDark';
    /** Quieter text after the title, such as a farm's " · SCP-01" code. */
    titleSuffix?: string;
}

/**
 * The header shared by every screen in the app.
 *
 * When centred the title is absolutely positioned, so it stays optically
 * centred no matter how wide the left and right slots are. When left-aligned it
 * sits in the row itself, next to the leading control.
 */
export default function ScreenHeader({
    title,
    left = 'menu',
    onLeftPress,
    right,
    align = 'center',
    variant = 'default',
    titleSuffix,
}: ScreenHeaderProps) {
    const isLeft = align === 'left'

    if (variant !== 'default') {
        const dark = variant === 'appBarDark'
        return (
            <View style={[screenHeaderStyles.appBar, dark && screenHeaderStyles.appBarDark]}>
                {left !== 'none' && (
                    <Pressable
                        onPress={onLeftPress}
                        style={screenHeaderStyles.appBarButton}
                        accessibilityRole="button"
                        accessibilityLabel={left === 'menu' ? 'Open menu' : 'Go back'}
                    >
                        <MaterialDesignIcons
                            name={left === 'menu' ? 'menu' : 'arrow-left'}
                            size={24}
                            color={dark ? COLORS.rdOnInverseBar : COLORS.rdText}
                        />
                    </Pressable>
                )}
                <Text
                    style={[screenHeaderStyles.appBarTitle, left === 'none' && screenHeaderStyles.appBarTitleInset, dark && screenHeaderStyles.appBarTitleDark]}
                    accessibilityRole="header"
                    // Two lines so a long farm name and its code stay readable
                    numberOfLines={2}
                >
                    {title}
                    {titleSuffix && <Text style={screenHeaderStyles.appBarSuffix}>{titleSuffix}</Text>}
                </Text>
                {right}
            </View>
        )
    }

    return (
        <View>
            <View style={screenHeaderStyles.container}>
                {!isLeft && (
                    <Text style={screenHeaderStyles.title} numberOfLines={1}>
                        {title}
                    </Text>
                )}

                <View style={[screenHeaderStyles.slot, isLeft && screenHeaderStyles.slotLead]}>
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

                {isLeft && (
                    <Text
                        style={[screenHeaderStyles.title, screenHeaderStyles.titleLeft]}
                        numberOfLines={1}
                    >
                        {title}
                    </Text>
                )}

                <View style={[screenHeaderStyles.slot, screenHeaderStyles.slotEnd]}>{right}</View>
            </View>
            <View style={screenHeaderStyles.divider} />
        </View>
    )
}
