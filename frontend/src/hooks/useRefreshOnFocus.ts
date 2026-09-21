import { useCallback, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';

/**
 * Runs `refresh` every time the screen comes back into focus, but not the first
 * time -- on first focus the screen has just loaded its data on mount.
 *
 * Tab screens stay mounted, and a screen opened on top of another does not
 * unmount it, so a record added or edited elsewhere would otherwise not show up
 * until the app restarts. `refresh` must be stable (useResource's `reload` is).
 */
export function useRefreshOnFocus(refresh: () => void) {
    const firstFocus = useRef(true)

    useFocusEffect(
        useCallback(() => {
            if (firstFocus.current) {
                firstFocus.current = false
                return
            }
            refresh()
        }, [refresh]),
    )
}
