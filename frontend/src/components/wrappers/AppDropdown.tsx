import React from "react";
import { Dropdown } from "react-native-element-dropdown";
import { DROPDOWN_STYLES } from "../../styles/wrappers/appCheckboxStyle";

type DropdownProps = React.ComponentProps<typeof Dropdown>
interface AppDropdownProps extends DropdownProps { }

export default function AppDropdown({ style, ...props }: AppDropdownProps) {
    return (
        <Dropdown
            style={style ? style : DROPDOWN_STYLES.base}
            {...props}
        ></Dropdown>
    )
}