import { useRef, useState } from 'react';
import { Image, Modal, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, ScrollViewInstance, Text, View, useWindowDimensions } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../../styles/theme';
import { treePhotoViewerStyles as styles } from '../../styles/farm/treePhotoViewerStyle';
import SwipeHintArrow from './SwipeHintArrow';

export type ViewerPhoto = {
    which: 'tree' | 'leaf'
    source: { uri: string; headers?: Record<string, string> } | undefined
}

interface TreePhotoViewerProps {
    visible: boolean
    photos: ViewerPhoto[]
    /** Which photo to open on. */
    initialIndex: number
    onClose: () => void
    /** Reports the photo in view, so the screen behind can follow. */
    onIndexChange?: (index: number) => void
}

/**
 * The tree and leaf photos at full size. The details screen crops each one to
 * a strip, so this is the only place the whole photo can be seen. Swipe
 * between the two; close with the button or the phone's Back.
 */
export default function TreePhotoViewer({ visible, photos, initialIndex, onClose, onIndexChange }: TreePhotoViewerProps) {
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const pagerRef = useRef<ScrollViewInstance>(null);
    const [index, setIndex] = useState(initialIndex);
    const [failed, setFailed] = useState<string[]>([]);

    function handleSwipeEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
        const next = Math.round(event.nativeEvent.contentOffset.x / width);
        setIndex(next);
        onIndexChange?.(next);
    }

    // The arrow's tap does what a swipe would
    function goTo(next: number) {
        pagerRef.current?.scrollTo({ x: next * width, animated: true });
        setIndex(next);
        onIndexChange?.(next);
    }

    // Opens on the photo that was tapped: Android ignores a starting offset,
    // so the pager is moved there once it has been laid out
    function handlePagerLayout() {
        setIndex(initialIndex);
        pagerRef.current?.scrollTo({ x: initialIndex * width, animated: false });
    }

    return (
        <Modal
            visible={visible}
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.backdrop}>
                {/* The status bar's icons are dark, and this window's setting can't be
                    changed from here, so on black they would vanish: the bar's own
                    strip stays the app's light colour, as on every other screen */}
                <View style={[styles.statusStrip, { height: insets.top }]} />
                <ScrollView
                    ref={pagerRef}
                    style={styles.pager}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onLayout={handlePagerLayout}
                    onMomentumScrollEnd={handleSwipeEnd}
                    accessibilityLabel="Tree and leaf photos, swipe to change"
                >
                    {photos.map(({ which, source }) => (
                        <View key={which} style={[styles.page, { width }]}>
                            {source && !failed.includes(source.uri) ? (
                                <Image
                                    source={source}
                                    // Named for TalkBack (QA C-list: images had no labels)
                                    accessible
                                    accessibilityRole="image"
                                    accessibilityLabel={which === 'tree' ? 'Tree photo' : 'Leaf photo'}
                                    style={styles.photo}
                                    resizeMode="contain"
                                    onError={() => setFailed((list) => [...list, source.uri])}
                                />
                            ) : (
                                <Text style={styles.unavailable}>This photo isn't available right now</Text>
                            )}
                        </View>
                    ))}
                </ScrollView>

                {photos.length > 1 && (index === 0
                    ? <SwipeHintArrow side="right" target={photos[1].which} onPress={() => goTo(1)} />
                    : <SwipeHintArrow side="left" target={photos[0].which} onPress={() => goTo(0)} />)}

                <Pressable
                    onPress={onClose}
                    style={[styles.closeButton, { top: insets.top + 12 }]}
                    accessibilityRole="button"
                    accessibilityLabel="Close photo"
                    hitSlop={8}
                >
                    <MaterialDesignIcons name={'close' as never} size={24} color={COLORS.rdTextInverse} />
                </Pressable>

                <View style={[styles.caption, { bottom: insets.bottom + 24 }]}>
                    <Text style={styles.captionText}>
                        {photos[index]?.which === 'leaf' ? 'Leaf photo' : 'Tree photo'}
                    </Text>
                </View>
            </View>
        </Modal>
    );
}
