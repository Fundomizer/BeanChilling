import { NavigationContainer } from '@react-navigation/native';
import { StyleSheet, useColorScheme } from 'react-native';
import { SystemBars } from 'react-native-edge-to-edge';
import {
	SafeAreaProvider,
	SafeAreaView,
} from 'react-native-safe-area-context';
import RootNav from './src/navigation/RootNav';

function App() {
	const isDarkMode = useColorScheme() === 'dark';

	return (
		<SafeAreaProvider>
			{/* <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} /> */}
			<SystemBars style='auto'></SystemBars>
			<AppContent />
		</SafeAreaProvider>
	);
}

function AppContent() {
	return (
		<SafeAreaView style={styles.container}>
			<NavigationContainer>
				<RootNav></RootNav>
			</NavigationContainer>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
});

export default App;
