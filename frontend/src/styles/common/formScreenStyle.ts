import { StyleSheet } from 'react-native';
import { COLORS } from '../theme';

/** The designs inset form fields 31dp and float the buttons well below them. */
export const formScreenStyles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    content: {
        flexGrow: 1,
        paddingHorizontal: 31,
        paddingTop: 16,
        paddingBottom: 32,
    },
    // Pushed to the bottom of the screen when the fields do not fill it
    actions: {
        marginTop: 'auto',
        paddingTop: 24,
        gap: 12,
    },
})
