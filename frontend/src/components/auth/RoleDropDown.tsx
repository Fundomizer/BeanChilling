
import { View } from 'react-native';
import { Dropdown } from 'react-native-element-dropdown';

const data = [
    { label: 'Farmer', value: 'Farmer' },
    { label: 'Roaster', value: 'Roaster' }
]

export default function RoleDropDown() {
    return (
        <View>
            <Dropdown
                // These first 4 fields are needed
                labelField='label'
                valueField='value'
                data={data}
                onChange={() => console.log('Role has been picked')}
                placeholder='Who are you?'
                style={{ height: 50 }}
            >
            </Dropdown>
        </View>
    )
}