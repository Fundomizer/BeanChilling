import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Text } from 'react-native';
import FarmOverviewScreen from '../src/screens/home/FarmOverviewScreen';
import YieldBar from '../src/components/harvest/YieldBar';
import { getFarmOverview } from '../src/services/harvest/getHarvests';

/**
 * "Average Farm" / "Nearby Farms" (thesis Figure 18) -- a proof of concept
 * drawn as two more bars on the Yield Comparison chart, only when there is
 * something to compare against.
 */

const mockGetJson = jest.fn();
jest.mock('../src/services/apiClient', () => ({
    getJson: (...args: unknown[]) => mockGetJson(...args),
    ServerUnreachableError: class ServerUnreachableError extends Error {},
}));
jest.mock('@react-navigation/native', () => ({
    useNavigation: () => ({ navigate: jest.fn() }),
    useFocusEffect: jest.fn(),
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() },
}));

beforeEach(() => mockGetJson.mockReset());

async function flush() {
    await ReactTestRenderer.act(async () => {
        await new Promise((resolve) => setImmediate(resolve))
    })
}

async function render() {
    let tree!: ReactTestRenderer.ReactTestRenderer
    await ReactTestRenderer.act(async () => {
        tree = ReactTestRenderer.create(<FarmOverviewScreen />)
    })
    await flush()
    return tree
}

describe('getFarmOverview', () => {
    test('maps the benchmark, defaulting nearby_farms_count to 0', async () => {
        mockGetJson.mockResolvedValueOnce({
            yields: [],
            summary: [],
            benchmark: { average_farm_kg: 1680, nearby_farms_kg: null, nearby_farms_count: 0 },
        })

        const overview = await getFarmOverview()

        expect(overview.benchmark).toEqual({ averageFarmKg: 1680, nearbyFarmsKg: null, nearbyFarmsCount: 0 })
    })

    test('a response with no benchmark at all maps to all-null, not a crash', async () => {
        mockGetJson.mockResolvedValueOnce({ yields: [], summary: [] })

        const overview = await getFarmOverview()

        expect(overview.benchmark).toEqual({ averageFarmKg: null, nearbyFarmsKg: null, nearbyFarmsCount: 0 })
    })
})

describe('the Yield Comparison chart', () => {
    test('with nothing to compare against, only the real farms are drawn', async () => {
        mockGetJson.mockResolvedValueOnce({
            yields: [{ farm_id: 1, farm_name: 'Highland Farm', total_kg: 400 }],
            summary: [],
            benchmark: { average_farm_kg: null, nearby_farms_kg: null, nearby_farms_count: 0 },
        })

        const tree = await render()
        const bars = tree.root.findAllByType(YieldBar)

        expect(bars.map((bar) => bar.props.item.farmName)).toEqual(['Highland Farm'])
        expect(tree.root.findAllByType(Text).some((node) => String(node.props.children).includes('proof of concept'))).toBe(false)
    })

    test('the average-farm and nearby-farms bars appear alongside the real ones, in a shared colour', async () => {
        mockGetJson.mockResolvedValueOnce({
            yields: [{ farm_id: 1, farm_name: 'Highland Farm', total_kg: 400 }],
            summary: [],
            benchmark: { average_farm_kg: 1680, nearby_farms_kg: 1920, nearby_farms_count: 3 },
        })

        const tree = await render()
        const bars = tree.root.findAllByType(YieldBar)

        expect(bars.map((bar) => bar.props.item.farmName)).toEqual(['Highland Farm', 'Average Farm', 'Nearby Farms (3)'])
        expect(bars[0].props.color).not.toBe(bars[1].props.color)
        expect(bars[1].props.color).toBe(bars[2].props.color)
        expect(bars[1].props.item.total).toBe('1,680 kg')
    })

    test('either figure can appear on its own', async () => {
        mockGetJson.mockResolvedValueOnce({
            yields: [],
            summary: [],
            benchmark: { average_farm_kg: 1680, nearby_farms_kg: null, nearby_farms_count: 0 },
        })

        const tree = await render()

        expect(tree.root.findAllByType(YieldBar).map((bar) => bar.props.item.farmName)).toEqual(['Average Farm'])
    })
})
