import { StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '../theme';

export const leafAttributeChecklistStyles = StyleSheet.create({
    // Two columns, so seven boxes don't push the rest of the form a screen down
    list: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: 4,
    },
    // Paper's Checkbox.Item pads its row; the negative margin lines the boxes
    // up with the labels above
    item: {
        width: '50%',
        marginLeft: -16,
    },
    label: {
        fontSize: TYPOGRAPHY.sizes.normal,
        color: COLORS.brandText,
        textAlign: 'left',
    },
});
