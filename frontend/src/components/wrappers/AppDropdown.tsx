import React from "react";
import { Image, ImageSourcePropType, ImageStyle, StyleProp } from "react-native";
import { Dropdown } from "react-native-element-dropdown";
import { DROPDOWN_STYLES } from "../../styles/wrappers/appDropdownStyle";

interface AppDropdownProps extends Omit<React.ComponentProps<typeof Dropdown>, 'renderLeftIcon'> {
    leftIcon?: ImageSourcePropType;
    leftIconImageStyle?: StyleProp<ImageStyle>;
}

export default function AppDropdown({ style, leftIcon, leftIconImageStyle, ...props }: AppDropdownProps) {
    return (
        <Dropdown
            {...props}
            containerStyle={DROPDOWN_STYLES.base.optionsContainer}
            itemContainerStyle={DROPDOWN_STYLES.base.itemContainer}
            itemTextStyle={DROPDOWN_STYLES.base.itemText}
            selectedTextStyle={DROPDOWN_STYLES.base.selectedText}
            placeholderStyle={DROPDOWN_STYLES.base.placeholder}
            mode="auto"
            dropdownPosition="bottom"

            style={[DROPDOWN_STYLES.base.dropdownContainer, style]}
            renderLeftIcon={
                leftIcon
                    ? () => <Image source={leftIcon} style={[DROPDOWN_STYLES.base.leftIcon, leftIconImageStyle]} resizeMode="contain" />
                    : undefined
            }
        ></Dropdown>
    )
}