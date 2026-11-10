import React from "react";
import { Image, ImageSourcePropType, ImageStyle, StyleProp, View } from "react-native";
import { Dropdown } from "react-native-element-dropdown";
import { DROPDOWN_STYLES } from "../../styles/wrappers/appDropdownStyle";

interface AppDropdownProps extends Omit<React.ComponentProps<typeof Dropdown>, 'renderLeftIcon'> {
    leftIcon?: ImageSourcePropType;
    leftIconImageStyle?: StyleProp<ImageStyle>;
    /**
     * How tall the tappable row is. The library only listens on the row
     * holding the text, not the box drawn around it, so a tap on the box's
     * padding did nothing (QA round 2). A spacer in the row makes the whole
     * box answer: 54 for the 56dp field, 38 for the 40dp month chip.
     */
    touchHeight?: number;
}

export default function AppDropdown({ style, leftIcon, leftIconImageStyle, touchHeight = 54, ...props }: AppDropdownProps) {
    return (
        <Dropdown
            {...props}
            // The library names its list "<accessibilityLabel> flatlist", which
            // TalkBack read as "undefined flatlist" (QA 2026-11-08 finding 4).
            accessibilityLabel={props.accessibilityLabel ?? (typeof props.placeholder === 'string' ? props.placeholder : undefined)}
            flatListProps={{ accessibilityLabel: `${typeof props.placeholder === 'string' ? props.placeholder : 'Options'}: list`, ...props.flatListProps }}
            containerStyle={DROPDOWN_STYLES.base.optionsContainer}
            itemContainerStyle={DROPDOWN_STYLES.base.itemContainer}
            itemTextStyle={DROPDOWN_STYLES.base.itemText}
            selectedTextStyle={DROPDOWN_STYLES.base.selectedText}
            placeholderStyle={DROPDOWN_STYLES.base.placeholder}
            mode="auto"
            // Opens upward when there is little room below, and never taller
            // than this, so the list stays inside the safe area instead of
            // running under the status or navigation bar
            dropdownPosition="auto"
            maxHeight={280}

            style={[DROPDOWN_STYLES.base.dropdownContainer, style]}
            renderLeftIcon={() => (
                <View style={[DROPDOWN_STYLES.base.touchSpacer, { minHeight: touchHeight }]} testID="dropdown-touch-spacer">
                    {leftIcon ? <Image source={leftIcon} style={[DROPDOWN_STYLES.base.leftIcon, leftIconImageStyle]} resizeMode="contain" /> : null}
                </View>
            )}
        ></Dropdown>
    )
}