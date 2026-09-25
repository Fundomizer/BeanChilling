import { useContext } from 'react';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * How much room a screen has to leave at its bottom edge for the phone's own
 * navigation bar (the back/home/recents buttons, or the gesture strip).
 *
 * The app draws edge to edge and App.tsx only insets the top, so anything a
 * screen places at its very bottom is drawn *under* that bar. There, a tap
 * lands on the system's Home or Back button instead of the app's own control
 * -- found on a 3-button Vivo, where "Save", "Upload" and the map's "Trees"
 * button were all partly or fully underneath it.
 *
 * Inside the bottom tabs the tab bar already pads itself past the system bar,
 * so a tab screen gets 0 here. Every other screen -- anything opened on top of
 * the tabs, and the sheets those screens open -- gets the bar's height. It's
 * worked out from where the screen is rendered, so a new screen gets this
 * right just by using it, with no list of screens to keep up to date.
 *
 * Apply it as extra bottom padding: on a bar that's pinned to the bottom (so
 * its background still runs to the edge of the screen, like the tab bar), or
 * at the end of scrolling content (so the last button can scroll fully clear).
 */
export function useBottomSafeSpace(): number {
    const insets = useSafeAreaInsets();
    const tabBarHeight = useContext(BottomTabBarHeightContext);
    return tabBarHeight === undefined ? insets.bottom : 0;
}
