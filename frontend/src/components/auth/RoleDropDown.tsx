
import { View } from 'react-native';
import { Dropdown } from 'react-native-element-dropdown';
import { signupscrnStyle } from '../../styles/authStyles';

type RoleDropDownProps = {
    roles: { label: string, value: string }[]
}

export default function RoleDropDown({ roles }: RoleDropDownProps) {
    return (
        <View>
            <Dropdown
                // These first 4 fields are needed
                labelField='label'
                valueField='value'
                data={roles}
                onChange={() => console.log('Role has been picked')}
                placeholder='Choose Role'
                style={signupscrnStyle.roleDropDownStyle}
            >
            </Dropdown>
        </View>
    )
}