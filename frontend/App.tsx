import { StatusBar, StyleSheet, useColorScheme, View } from 'react-native';
import {
	SafeAreaProvider,
	SafeAreaView,
} from 'react-native-safe-area-context';
import BottomNavTabs from './src/navigation/HomeBottomNavTab';
import { NavigationContainer } from '@react-navigation/native';
import AuthStackNav from './src/navigation/AuthStackNav';

function App() {
	const isDarkMode = useColorScheme() === 'dark';

	return (
		<SafeAreaProvider>
			<StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
			<AppContent />
		</SafeAreaProvider>
	);
}

function AppContent() {
	return (
		<SafeAreaView style={styles.container}>
			<NavigationContainer>
				<AuthStackNav></AuthStackNav>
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
