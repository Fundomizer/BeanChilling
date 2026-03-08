import { Text, View, Button, Alert } from "react-native"
import { getLocation } from "../../services/GISServices"

export default function DashboardScreen() {
    return (
        <View>
            <Text>Welcome to the Dashboard Screen</Text>
            <Button title="Sample fetch" onPress={ async () => {
                const response = await getLocation()
                console.log(response);
                Alert.alert('Received message', response.message)

            }}></Button>
        </View>
    )
}