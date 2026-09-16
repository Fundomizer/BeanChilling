import { Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ScreenHeader from '../../components/common/ScreenHeader';
import { COLORS } from '../../styles/theme';
import { scannerScreenStyles } from '../../styles/home/scannerScreenStyle';

/**
 * Placeholder for the leaf scanner.
 *
 * The tab and the dashboard's Scan Leaf action both point here so neither is a
 * dead end, but the scanner itself is not built: there is no camera or barcode
 * dependency in the project yet, and adding one means a native rebuild and a
 * runtime camera permission. That is its own piece of work, not a detail of the
 * navigation redesign.
 */
export default function ScannerScreen() {
    return (
        <View style={scannerScreenStyles.root}>
            <ScreenHeader title="Scanner" left="none" />

            <View style={scannerScreenStyles.body}>
                <MaterialDesignIcons
                    name={'line-scan' as never}
                    size={64}
                    color={COLORS.mutedText}
                />
                <Text style={scannerScreenStyles.title}>Scanner coming soon</Text>
                <Text style={scannerScreenStyles.caption}>
                    Point the camera at a coffee leaf to check its health.
                </Text>
            </View>
        </View>
    )
}
