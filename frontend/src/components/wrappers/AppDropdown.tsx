import React from "react";
import { Image, ImageSourcePropType } from "react-native";
import { Dropdown } from "react-native-element-dropdown";
import { DROPDOWN_STYLES } from "../../styles/wrappers/appDropdownStyle";

interface AppDropdownProps extends Omit<React.ComponentProps<typeof Dropdown>, 'renderLeftIcon'> {
    leftIcon?: ImageSourcePropType;
}

export default function AppDropdown({ style, leftIcon, ...props }: AppDropdownProps) {
    return (
        <Dropdown
            style={style ? style : DROPDOWN_STYLES.base}

            renderLeftIcon={
                leftIcon
                    ? () => <Image source={leftIcon} style={DROPDOWN_STYLES.leftIcon} resizeMode="contain" />
                    : undefined
            }
            {...props}
        ></Dropdown>
    )
}