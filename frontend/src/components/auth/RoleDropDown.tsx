
import { View } from 'react-native';
import { Dropdown } from 'react-native-element-dropdown';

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
                placeholder='Who are you?'
                style={{ height: 50 }} // TODO change this from inline style to external later on
            >
            </Dropdown>
        </View>
    )
}