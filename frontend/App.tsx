import { NavigationContainer } from '@react-navigation/native';
import { StyleSheet, useColorScheme } from 'react-native';
import { SystemBars } from 'react-native-edge-to-edge';
import {
	SafeAreaProvider,
	SafeAreaView,
} from 'react-native-safe-area-context';
import RootNav from './src/navigation/RootNav';
import { PaperProvider } from 'react-native-paper';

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
	// Only the top edge is inset here: the bottom tab bar pads itself so its
	// background runs to the bottom of the screen, as the designs show.
	return (
		<SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
			<PaperProvider>
				<NavigationContainer>
					<RootNav></RootNav>
				</NavigationContainer>
			</PaperProvider>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
});

export default App;
