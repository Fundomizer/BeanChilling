import { View } from "react-native";
import { Checkbox } from "react-native-paper";
import { CHECKBOX_STYLES } from "../../styles/wrappers/appCheckboxStyle";

type CheckboxItemProps = React.ComponentProps<typeof Checkbox.Item>
interface AppCheckboxProps extends CheckboxItemProps { }

export default function AppCheckbox({
    style: containerStyle,
    labelStyle,
    rippleColor = 'transparent',
    color = CHECKBOX_STYLES.base.box.color,
    ...props
}: AppCheckboxProps) {
    return (
        <View style={[CHECKBOX_STYLES.base.container, containerStyle]}>
            <Checkbox.Item
                {...props}
                rippleColor={rippleColor}
                color={color}
                labelStyle={[CHECKBOX_STYLES.base.label, labelStyle]}
            >
            </Checkbox.Item>
        </View>
    )
}