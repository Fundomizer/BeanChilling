import { ComponentRef, RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, ScrollView, TextInput, View } from 'react-native';

/**
 * Keeps a form's fields and its fixed button clear of the on-screen keyboard.
 *
 * The app draws edge to edge, and on Android that can leave the window at full
 * height with the keyboard drawn over its bottom: the last field (Confirm
 * password) sat behind the keyboard where it could not be seen as it was typed.
 * Rather than assume which, this measures how far the keyboard actually
 * overlaps the screen's root view. It is 0 when the system already resized the
 * window, so nothing is padded twice. Pad the root view's bottom by the
 * returned number; the focused field is scrolled into view as well.
 */
export function useKeyboardOverlap(
    rootRef: RefObject<ComponentRef<typeof View> | null>,
    scrollRef?: RefObject<ComponentRef<typeof ScrollView> | null>,
): number {
    const [overlap, setOverlap] = useState(0)
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

    const scrollFocusedIntoView = useCallback(() => {
        const scroll = scrollRef?.current
        const input = TextInput.State.currentlyFocusedInput?.()
        const inner = scroll?.getInnerViewRef?.()
        if (!scroll || !input || !inner) return
        input.measureLayout(
            inner as never,
            (_x: number, y: number) => scroll.scrollTo({ y: Math.max(0, y - 96), animated: true }),
            () => {},
        )
    }, [scrollRef])

    useEffect(() => {
        const show = Keyboard.addListener('keyboardDidShow', (event) => {
            const keyboardTop = event.endCoordinates.screenY
            rootRef.current?.measureInWindow((_x, y, _w, height) => {
                setOverlap(Math.max(0, Math.round(y + height - keyboardTop)))
                // After the padding has been laid out
                if (timer.current) clearTimeout(timer.current)
                timer.current = setTimeout(scrollFocusedIntoView, 120)
            })
        })
        const hide = Keyboard.addListener('keyboardDidHide', () => setOverlap(0))
        return () => {
            show.remove()
            hide.remove()
            if (timer.current) clearTimeout(timer.current)
        }
    }, [rootRef, scrollFocusedIntoView])

    return overlap
}
