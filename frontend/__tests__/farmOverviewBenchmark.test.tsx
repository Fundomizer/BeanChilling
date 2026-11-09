import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Text } from 'react-native';
import FarmOverviewScreen from '../src/screens/home/FarmOverviewScreen';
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

// The redesign (Figma "Harvest · Farm Overview") dropped the Average Farm and
// Nearby Farms bars: the tab now shows each of the owner's farms by its last
// recorded season, from the same harvest summary Farm details uses.
describe('the Harvest tab', () => {
    function answer(path: string) {
        if (path === '/api/farms') return Promise.resolve([{ farm_id: 1, name: 'Highland Farm', code: 'HF-01', tree_count: 10 }])
        if (path === '/api/farms/1/harvest-summary') {
            return Promise.resolve({
                farm_id: 1,
                latest_harvest: { harvest_date: '2026-05-18', quantity_kg: 320 },
                estimate: { status: 'not_enough_data', closed_seasons: 1, seasons_needed: 2 },
                seasons: [{ start: '2026-04-20', end: '2026-05-18', total_kg: 500, records: [] }],
            })
        }
        if (path === '/api/harvests') {
            return Promise.resolve([
                { harvest_id: 1, farm_id: 1, farm_name: 'Highland Farm', harvest_date: '2026-04-20', quantity: 300, unit: 'kg' },
                { harvest_id: 2, farm_id: 1, farm_name: 'Highland Farm', harvest_date: '2026-05-18', quantity: 200, unit: 'kg' },
            ])
        }
        return Promise.resolve([])
    }

    test('draws one bar per farm from its last recorded season', async () => {
        mockGetJson.mockImplementation(answer)

        const tree = await render()
        const texts = tree.root.findAllByType(Text).map((node) => [node.props.children].flat().join(''))

        expect(texts).toContain('500 kg')
        expect(texts.some((text) => text.includes('Highland Farm'))).toBe(true)
        expect(texts).toContain('Recorded yield per farm for the 2026 season (actual records, not estimates).')
        expect(texts.some((text) => text.includes('Average Farm') || text.includes('Nearby Farms'))).toBe(false)
    })

    test('a season still running is shown, not 0 kg (the server counts finished seasons only)', async () => {
        mockGetJson.mockImplementation((path: string) => {
            if (path === '/api/farms/1/harvest-summary') {
                return Promise.resolve({
                    farm_id: 1,
                    latest_harvest: { harvest_date: '2026-11-04', quantity_kg: 69 },
                    estimate: { status: 'not_enough_data', closed_seasons: 0, seasons_needed: 2 },
                    seasons: [],
                })
            }
            if (path === '/api/harvests') {
                return Promise.resolve([
                    { harvest_id: 1, farm_id: 1, farm_name: 'Highland Farm', harvest_date: '2026-11-04', quantity: 69, unit: 'kg' },
                ])
            }
            return answer(path)
        })

        const tree = await render()
        const texts = tree.root.findAllByType(Text).map((node) => [node.props.children].flat().join(''))

        expect(texts).toContain('69 kg')
        expect(texts).not.toContain('0 kg')
    })
})
