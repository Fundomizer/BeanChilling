jest.mock('@maplibre/maplibre-react-native', () => ({}));
import { FIT_MARGIN } from '../src/hooks/useFitFarmOnce';

/** QA C-list: edge pins and their selection ring were cut at the map's edge. */
test('the fit keeps a pin plus its ring inside the map', () => {
    const pinRadius = 18, ring = 6;
    expect(FIT_MARGIN.x).toBeGreaterThanOrEqual(pinRadius + ring + 16);
    expect(FIT_MARGIN.y).toBeGreaterThanOrEqual(pinRadius + ring + 16);
});
