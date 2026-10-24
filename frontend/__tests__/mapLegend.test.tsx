import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import TreeMarker from '../src/components/farm/TreeMarker';
import MapLegend from '../src/components/farm/MapLegend';
import { CoffeeTree } from '../src/types/GISTypes';

function tree(overrides: Partial<CoffeeTree>): CoffeeTree {
    return {
        coordinates: [125.128, 8.158],
        id: 1,
        name: 'Tree 5',
        coffeeType: 'arabica',
        farm: 'Kaamulan Estate',
        farmId: 3,
        datePlanted: new Date('2026-09-24'),
        dateDocumented: new Date('2026-09-24'),
        treeAge: '1 month',
        ...overrides,
    };
}

async function render(element: React.ReactElement) {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
        renderer = ReactTestRenderer.create(element);
    });
    return renderer;
}

const texts = (renderer: ReactTestRenderer.ReactTestRenderer) =>
    renderer.root.findAllByType(Text).map((node) => node.props.children);

describe('tree pins and the map legend', () => {
    test("a pin shows the tree's variety, not the first letter of its name", async () => {
        expect(texts(await render(<TreeMarker coffeeTree={tree({ name: 'Tree 5', coffeeType: 'arabica' })} />))).toEqual(['A']);
        expect(texts(await render(<TreeMarker coffeeTree={tree({ name: 'Arabica', coffeeType: 'robusta' })} />))).toEqual(['R']);
    });

    test('the legend explains both letters when both varieties are on the map', async () => {
        const legend = await render(<MapLegend trees={[tree({ coffeeType: 'robusta' }), tree({ coffeeType: 'arabica' })]} />);

        expect(texts(legend)).toEqual(['LEGEND', 'A', 'Arabica', 'R', 'Robusta']);
        expect(legend.root.findAll((node) => node.props.accessibilityLabel === 'A is Arabica, R is Robusta')).not.toHaveLength(0);
    });

    test('the legend lists only the varieties on the map', async () => {
        expect(texts(await render(<MapLegend trees={[tree({ coffeeType: 'arabica' })]} />))).toEqual(['LEGEND', 'A', 'Arabica']);
        expect(texts(await render(<MapLegend trees={[tree({ coffeeType: 'robusta' })]} />))).toEqual(['LEGEND', 'R', 'Robusta']);
    });

    test('a map with no trees shows no legend', async () => {
        expect((await render(<MapLegend trees={[]} />)).toJSON()).toBeNull();
    });
});
