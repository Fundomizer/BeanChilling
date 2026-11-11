import { Image, StyleSheet, View } from 'react-native';

/**
 * The coffee-branch line art in the corners of Sign in and Create an account
 * (Figma "Corner branch" top right, "Corner sprig" bottom left). Decorative
 * only: it sits behind the form and takes no touches.
 */
export default function AuthCornerArt() {
    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants">
            {/* Decoration: TalkBack skips it */}
            <Image source={require('../../assets/authAssets/cornerBranch.png')} style={styles.branch} accessible={false} importantForAccessibility="no" />
            <Image source={require('../../assets/authAssets/cornerSprig.png')} style={styles.sprig} accessible={false} importantForAccessibility="no" />
        </View>
    );
}

const styles = StyleSheet.create({
    branch: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: 200,
        height: 200,
        opacity: 0.6,
    },
    sprig: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        width: 120,
        height: 140,
        opacity: 0.6,
    },
});
