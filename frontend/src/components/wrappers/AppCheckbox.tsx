import { View } from "react-native";
import { Checkbox } from "react-native-paper";
import { CHECKBOX_STYLES } from "../../styles/wrappers/appCheckboxStyle";

type CheckboxItemProps = React.ComponentProps<typeof Checkbox.Item>
interface AppCheckboxProps extends CheckboxItemProps { }

export default function AppCheckbox({ style, labelStyle, ...props }: AppCheckboxProps) {
    return (
        <View style={style ?? CHECKBOX_STYLES.base.container}>
            <Checkbox.Item
                rippleColor={CHECKBOX_STYLES.base.box.rippleColor}
                color={CHECKBOX_STYLES.base.box.color}
                labelStyle={labelStyle ? labelStyle : CHECKBOX_STYLES.base.label}
                {...props}
            >
            </Checkbox.Item>
        </View>
    )
}