import { NavigationContainer } from '@react-navigation/native';
import { StyleSheet } from 'react-native';
import { SystemBars } from 'react-native-edge-to-edge';
import {
	SafeAreaProvider,
	SafeAreaView,
} from 'react-native-safe-area-context';
import RootNav from './src/navigation/RootNav';
import ConnectionBanner from './src/components/common/ConnectionBanner';
import CameraHost from './src/components/camera/CameraHost';
import ConfirmHost from './src/components/common/ConfirmHost';
import UndoDeleteHost from './src/components/common/UndoDeleteHost';
import { navigationRef } from './src/navigation/navigationRef';
import { PaperProvider } from 'react-native-paper';
import { COLORS, PAPER_THEME } from './src/styles/theme';

function App() {
	return (
		<SafeAreaProvider>
			{/* The app has no dark theme, so the bar icons are always dark. 'auto' followed
			    the phone's dark mode and drew pale icons on this light background. */}
			<SystemBars style='dark'></SystemBars>
			{/* Above the safe area so Paper's portals - the map's FAB scrim, for
			    one - cover the whole screen rather than stopping at the inset. */}
			<PaperProvider theme={PAPER_THEME}>
				<AppContent />
				<CameraHost />
				<ConfirmHost />
				<UndoDeleteHost />
			</PaperProvider>
		</SafeAreaProvider>
	);
}

function AppContent() {
	// Only the top edge is inset here: the bottom tab bar pads itself so its
	// background runs to the bottom of the screen, as the designs show.
	return (
		<SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
			{/* Above the navigator so it shows on every screen, pushing it down
			    rather than covering a header */}
			<ConnectionBanner />
			<NavigationContainer ref={navigationRef}>
				<RootNav></RootNav>
			</NavigationContainer>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		// Fills the status bar's inset too; without it the phone's window colour
		// (near-black in dark mode) shows there
		backgroundColor: COLORS.background,
	},
});

export default App;
