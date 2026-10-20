import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Image, Modal, ScrollView, StyleSheet, Text, useWindowDimensions } from 'react-native';
import TreeDetailsScreen from '../src/screens/farm/TreeDetailsScreen';
import { COLORS } from '../src/styles/theme';

/**
 * The tree and leaf photos on Tree Details sit side by side and swipe; the
 * Tree / Leaf pills follow the swipe, and tapping one slides to its photo.
 */

const tree = {
    id: '3',
    name: 'Robusta',
    coffeeType: 'robusta',
    coordinates: [120.39, 16.55],
    datePlanted: '2026-09-26',
    treePhotoUrl: '/api/photos/tree-3.jpg',
    leafPhotoUrl: '/api/photos/leaf-3.jpg',
    qrCode: 'TREE-3',
    farmName: 'edu',
};

jest.mock('@react-navigation/native', () => ({
    useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
    useRoute: () => ({ params: { tree } }),
}));
jest.mock('../src/hooks/useBottomSafeSpace', () => ({ useBottomSafeSpace: () => 0 }));
jest.mock('react-native-safe-area-context', () => ({
    useSafeAreaInsets: () => ({ top: 24, bottom: 0, left: 0, right: 0 }),
}));

const HERO_WIDTH = 300;
const scrollTo = jest.fn();

function renderScreen() {
    let rendered!: ReactTestRenderer.ReactTestRenderer
    ReactTestRenderer.act(() => {
        rendered = ReactTestRenderer.create(<TreeDetailsScreen />)
    })
    // The pager sizes its pages from the hero's measured width
    const hero = rendered.root.findAll((node) => typeof node.props.onLayout === 'function')[0]
    ReactTestRenderer.act(() => {
        hero.props.onLayout({ nativeEvent: { layout: { width: HERO_WIDTH, height: 210, x: 0, y: 0 } } })
    })
    // Under jest the pager is react-native's mock ScrollView; spy on its scrollTo
    pager(rendered).instance.scrollTo = scrollTo
    return rendered
}

function pager(rendered: ReactTestRenderer.ReactTestRenderer) {
    return rendered.root.findAll((node) => node.type === ScrollView && node.props.horizontal === true)[0]
}

function pill(rendered: ReactTestRenderer.ReactTestRenderer, label: 'Tree' | 'Leaf') {
    const text = rendered.root.findAllByType(Text).find((node) => node.props.children === label)!
    // The label is drawn in the ink colour only while its pill is the selected one
    const selected = StyleSheet.flatten(text.props.style).color === COLORS.inkText
    let node = text.parent!
    while (typeof node.props.onPress !== 'function') node = node.parent!
    return { selected, press: () => ReactTestRenderer.act(() => { node.props.onPress() }) }
}

beforeEach(() => scrollTo.mockClear());

test('the tree photo and the leaf photo are two pages of one horizontal pager', () => {
    const rendered = renderScreen()

    expect(pager(rendered).props.pagingEnabled).toBe(true)
    const sources = rendered.root.findAllByType(Image).map((image) => image.props.source?.uri)
    expect(sources.some((uri) => String(uri).endsWith('/api/photos/tree-3.jpg'))).toBe(true)
    expect(sources.some((uri) => String(uri).endsWith('/api/photos/leaf-3.jpg'))).toBe(true)
})

test('it starts on the tree photo', () => {
    const rendered = renderScreen()

    expect(pill(rendered, 'Tree').selected).toBe(true)
    expect(pill(rendered, 'Leaf').selected).toBe(false)
})

test('swiping to the leaf photo highlights the Leaf pill, and swiping back the Tree pill', () => {
    const rendered = renderScreen()

    ReactTestRenderer.act(() => {
        pager(rendered).props.onMomentumScrollEnd({ nativeEvent: { contentOffset: { x: HERO_WIDTH, y: 0 } } })
    })
    expect(pill(rendered, 'Leaf').selected).toBe(true)
    expect(pill(rendered, 'Tree').selected).toBe(false)

    ReactTestRenderer.act(() => {
        pager(rendered).props.onMomentumScrollEnd({ nativeEvent: { contentOffset: { x: 0, y: 0 } } })
    })
    expect(pill(rendered, 'Tree').selected).toBe(true)
})

test('a swipe that stops partway settles on the nearer photo', () => {
    const rendered = renderScreen()

    ReactTestRenderer.act(() => {
        pager(rendered).props.onMomentumScrollEnd({ nativeEvent: { contentOffset: { x: HERO_WIDTH * 0.4, y: 0 } } })
    })
    expect(pill(rendered, 'Tree').selected).toBe(true)
})

test('tapping a pill slides the pager to that photo', () => {
    const rendered = renderScreen()

    pill(rendered, 'Leaf').press()
    expect(scrollTo).toHaveBeenLastCalledWith({ x: HERO_WIDTH, animated: true })
    expect(pill(rendered, 'Leaf').selected).toBe(true)

    pill(rendered, 'Tree').press()
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 0, animated: true })
    expect(pill(rendered, 'Tree').selected).toBe(true)
})

describe('the swipe hint arrow', () => {
    // Arrows labelled `label` on the page itself, not inside the full-size viewer
    function pageArrows(rendered: ReactTestRenderer.ReactTestRenderer, label: string) {
        const modal = rendered.root.findByType(Modal)
        const inModal = new Set(modal.findAll(() => true))
        return rendered.root.findAll((node) =>
            node.props.accessibilityLabel === label && typeof node.props.onPress === 'function' && !inModal.has(node))
    }

    test('points right, at the leaf photo, while the tree photo shows', () => {
        const rendered = renderScreen()

        expect(pageArrows(rendered, 'Show the leaf photo')).toHaveLength(1)
        expect(pageArrows(rendered, 'Show the tree photo')).toHaveLength(0)
    })

    test('tapping it slides to the leaf photo, and it then points back left', () => {
        const rendered = renderScreen()

        ReactTestRenderer.act(() => { pageArrows(rendered, 'Show the leaf photo')[0].props.onPress() })

        expect(scrollTo).toHaveBeenLastCalledWith({ x: HERO_WIDTH, animated: true })
        expect(pill(rendered, 'Leaf').selected).toBe(true)
        expect(pageArrows(rendered, 'Show the leaf photo')).toHaveLength(0)
        expect(pageArrows(rendered, 'Show the tree photo')).toHaveLength(1)
    })

    test('it follows a swipe too', () => {
        const rendered = renderScreen()

        ReactTestRenderer.act(() => {
            pager(rendered).props.onMomentumScrollEnd({ nativeEvent: { contentOffset: { x: HERO_WIDTH, y: 0 } } })
        })

        expect(pageArrows(rendered, 'Show the tree photo')).toHaveLength(1)
    })

    test('the full-size viewer has one too, and tapping it moves the photo behind as well', () => {
        const rendered = renderScreen()
        const open = rendered.root.findAll((node) =>
            node.props.accessibilityLabel === 'View the tree photo full size' && typeof node.props.onPress === 'function')[0]
        ReactTestRenderer.act(() => { open.props.onPress() })
        const modal = rendered.root.findByType(Modal)
        const viewerArrow = (label: string) => modal.findAll((node) =>
            node.props.accessibilityLabel === label && typeof node.props.onPress === 'function')

        expect(viewerArrow('Show the leaf photo')).toHaveLength(1)
        ReactTestRenderer.act(() => { viewerArrow('Show the leaf photo')[0].props.onPress() })

        expect(viewerArrow('Show the tree photo')).toHaveLength(1)
        expect(modal.findAllByType(Text).some((node) => node.props.children === 'Leaf photo')).toBe(true)
        expect(pill(rendered, 'Leaf').selected).toBe(true)
    })
})

describe('tapping a photo opens it full size', () => {
    function viewer(rendered: ReactTestRenderer.ReactTestRenderer) {
        return rendered.root.findByType(Modal)
    }

    function press(rendered: ReactTestRenderer.ReactTestRenderer, label: string) {
        const target = rendered.root.findAll((node) => node.props.accessibilityLabel === label && typeof node.props.onPress === 'function')[0]
        ReactTestRenderer.act(() => { target.props.onPress() })
    }

    function windowWidth(): number {
        let width = 0
        function Probe() {
            width = useWindowDimensions().width
            return null
        }
        ReactTestRenderer.act(() => { ReactTestRenderer.create(<Probe />) })
        return width
    }

    test('the viewer is closed until a photo is tapped', () => {
        expect(viewer(renderScreen()).props.visible).toBe(false)
    })

    test('tapping the photo opens the viewer, and its close button closes it', () => {
        const rendered = renderScreen()

        press(rendered, 'View the tree photo full size')
        expect(viewer(rendered).props.visible).toBe(true)

        press(rendered, 'Close photo')
        expect(viewer(rendered).props.visible).toBe(false)
    })

    test('the viewer shows each photo whole, not cropped', () => {
        const rendered = renderScreen()
        press(rendered, 'View the tree photo full size')

        const photos = viewer(rendered).findAllByType(Image)
        expect(photos).toHaveLength(2)
        for (const photo of photos) expect(photo.props.resizeMode).toBe('contain')
    })

    test('swiping to the leaf in the viewer moves the photo behind it too', () => {
        const rendered = renderScreen()
        press(rendered, 'View the tree photo full size')
        scrollTo.mockClear()

        const viewerPager = viewer(rendered).findAll((node) => node.type === ScrollView && node.props.horizontal === true)[0]
        const width = windowWidth()
        expect(width).toBeGreaterThan(0)
        ReactTestRenderer.act(() => {
            viewerPager.props.onMomentumScrollEnd({ nativeEvent: { contentOffset: { x: width, y: 0 } } })
        })

        expect(pill(rendered, 'Leaf').selected).toBe(true)
        expect(scrollTo).toHaveBeenCalledWith({ x: HERO_WIDTH, animated: false })
    })
})
