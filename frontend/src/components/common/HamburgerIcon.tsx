import { View } from 'react-native';
import { hamburgerIconStyles } from '../../styles/common/hamburgerIconStyle';

interface HamburgerIconProps {
    /** Bar colour. Defaults to the theme's tab bar brown. */
    color?: string;
}

/**
 * The three-bar menu glyph.
 *
 * Drawn with plain Views rather than an image because the design defines it as
 * three rounded rectangles, so there is no artwork to export.
 */
export default function HamburgerIcon({ color }: HamburgerIconProps) {
    const bar = color ? [hamburgerIconStyles.bar, { backgroundColor: color }] : hamburgerIconStyles.bar

    return (
        <View style={hamburgerIconStyles.container}>
            <View style={bar} />
            <View style={bar} />
            <View style={bar} />
        </View>
    )
}
