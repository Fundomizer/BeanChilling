import { getMapStyles } from '../src/services/gis/getMapStyles';

declare const require: any;

// The map's style button shows only an icon; a name the icon set doesn't have
// renders an empty button rather than failing, so check each one exists.
const glyphs = require('@react-native-vector-icons/material-design-icons/glyphmaps/MaterialDesignIcons.json');

test('every map style has its own icon that the icon set actually contains', () => {
    const styles = getMapStyles();
    for (const style of styles) {
        expect(glyphs).toHaveProperty([style.icon]);
    }
    expect(new Set(styles.map((style) => style.icon)).size).toBe(styles.length);
});
