import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { StyleSheet, Text } from 'react-native';
import * as ReactNative from 'react-native';
import AsyncState from '../src/components/common/AsyncState';
import CardGrid from '../src/components/common/CardGrid';
import { codeTail } from '../src/utils/codeTail';
import { actionButtonStyles } from '../src/styles/common/actionButtonStyle';
import { roasterStyles } from '../src/styles/roaster/roasterStyles';
import { formScreenStyles } from '../src/styles/common/formScreenStyle';
import { LAYOUT } from '../src/styles/theme';

function flat(style: unknown) {
    return StyleSheet.flatten(style as never) ?? {}
}

function render(element: React.ReactElement) {
    let tree!: ReactTestRenderer.ReactTestRenderer
    ReactTestRenderer.act(() => {
        tree = ReactTestRenderer.create(element)
    })
    mounted.push(tree)
    return tree
}

let mockWidth = 360
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
    __esModule: true,
    default: () => ({ width: mockWidth, height: 800, scale: 2, fontScale: 1 }),
}))

function atWidth(width: number) {
    mockWidth = width
}

// Unmounted after each test, so the placeholders' looping pulse stops and Jest can exit
const mounted: ReactTestRenderer.ReactTestRenderer[] = []
afterEach(() => {
    ReactTestRenderer.act(() => mounted.splice(0).forEach((tree) => tree.unmount()))
})

describe('farm codes wrap as one piece', () => {
    test('the line can only break before the dot, and never inside the code', () => {
        const tail = codeTail('SCP-01')
        expect(tail).toBe(' · SCP‑01')
        // The only ordinary (breakable) space is the one before the dot
        expect(tail.split(' ').length).toBe(2)
        expect(tail).not.toContain('-')
    })
})

describe('farm cards', () => {
    const cards = [<Text key="a">A</Text>, <Text key="b">B</Text>, <Text key="c">C</Text>]
    // Host views only, compared as numbers so a failure prints a number, not a React tree
    const wrapping = (tree: ReactTestRenderer.ReactTestRenderer) =>
        tree.root.findAll((node) => typeof node.type === 'string' && flat(node.props.style).flexWrap === 'wrap')
    const halfWidthCells = (tree: ReactTestRenderer.ReactTestRenderer) =>
        tree.root.findAll((node) => typeof node.type === 'string' && flat(node.props.style).maxWidth === '50%').length

    test('one column on a phone', () => {
        atWidth(360)
        const tree = render(<CardGrid>{cards}</CardGrid>)
        expect(tree.root.findAllByType(Text).length).toBe(3)
        expect(wrapping(tree).length).toBe(0)
        expect(halfWidthCells(tree)).toBe(0)
    })

    test('two columns from 600dp wide', () => {
        atWidth(LAYOUT.twoColumnsFrom + 100)
        const tree = render(<CardGrid>{cards}</CardGrid>)
        expect(wrapping(tree).length).toBe(1)
        expect(halfWidthCells(tree)).toBe(3)
    })
})

describe('content on a tablet', () => {
    test('pages and forms stop at a readable width, centred', () => {
        for (const style of [roasterStyles.body, formScreenStyles.content, roasterStyles.footer]) {
            expect(flat(style)).toMatchObject({ maxWidth: LAYOUT.readableWidth, alignSelf: 'center', width: '100%' })
        }
    })
})

describe('large font sizes', () => {
    test('buttons grow with their label instead of clipping it', () => {
        expect(flat(actionButtonStyles.button).minHeight).toBe(46)
        expect(flat(actionButtonStyles.button).height).toBeUndefined()
    })
})

describe('loading', () => {
    test('a page shows card placeholders, not a lone spinner', () => {
        const tree = render(<AsyncState loading hasData={false}><Text>Loaded</Text></AsyncState>)
        expect(tree.root.findAll((node) => node.props.accessibilityLabel === 'Loading' && node.props.accessibilityRole === 'progressbar').length).toBeGreaterThan(0)
        expect(tree.root.findAllByType(ReactNative.ActivityIndicator).length).toBe(0)
    })

    test('a small spot can still ask for a spinner', () => {
        const tree = render(<AsyncState loading hasData={false} placeholder="spinner"><Text>Loaded</Text></AsyncState>)
        expect(tree.root.findAllByType(ReactNative.ActivityIndicator).length).toBe(1)
    })

    test('content already on screen stays during a refresh', () => {
        const tree = render(<AsyncState loading hasData><Text>Loaded</Text></AsyncState>)
        expect(tree.root.findByType(Text).props.children).toBe('Loaded')
    })
})
