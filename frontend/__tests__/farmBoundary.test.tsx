import { act, create } from 'react-test-renderer';
import FarmBoundaryLayer from '../src/components/farm/FarmBoundaryLayer';
import { getFarmBoundary, resetFarmBoundary, saveFarmBoundary } from '../src/services/farms/getBoundary';
import { getJson, sendJson } from '../src/services/apiClient';

jest.mock('../src/services/apiClient', () => ({
    ...jest.requireActual('../src/services/apiClient'),
    getJson: jest.fn(),
    sendJson: jest.fn(),
}));

describe('farm boundary', () => {
    beforeEach(() => jest.clearAllMocks());

    it('reads the outline without needing an account and tolerates an empty reply', async () => {
        (getJson as jest.Mock).mockResolvedValue(null);
        expect(await getFarmBoundary('7')).toEqual({ polygon: null, edited: false });
        expect(getJson).toHaveBeenCalledWith('/api/farms/7/boundary', undefined);
    });

    it('saves the tapped corners and resets to automatic', async () => {
        (sendJson as jest.Mock).mockResolvedValue({ polygon: [], edited: true });
        const corners: [number, number][] = [[120.59, 16.39], [120.61, 16.39], [120.61, 16.41]];
        await saveFarmBoundary('7', corners);
        expect(sendJson).toHaveBeenCalledWith('/api/farms/7/boundary', 'PUT', { polygon: corners });

        await resetFarmBoundary('7');
        expect(sendJson).toHaveBeenCalledWith('/api/farms/7/boundary', 'DELETE');
    });

    it('draws nothing until there are 3 corners, then a closed ring', () => {
        let two: any
        act(() => { two = create(<FarmBoundaryLayer ring={[[1, 1], [2, 2]]} />); });
        expect(two.toJSON()).toBeNull();

        let three: any
        act(() => { three = create(<FarmBoundaryLayer ring={[[1, 1], [2, 1], [2, 2]]} />); });
        // Two sources now: the fill (what the farm keeps) and the outline
        const sources = three.toJSON() as unknown as { type: string; props: { shape: GeoJSON.Feature<GeoJSON.Polygon> } }[];
        expect(sources.map((node) => node.type)).toEqual(['ShapeSource', 'ShapeSource']);
        expect(sources[1].props.shape.geometry.coordinates[0]).toEqual([[1, 1], [2, 1], [2, 2], [1, 1]]);
    });
});
