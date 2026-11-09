import { withoutMapLabels } from '../src/utils/mapLabels';

// The small farm map cards drop town and road names, which were cut off at
// the card's edge; everything else on the map stays
test('drops only the text layers from a map style', () => {
    const style = JSON.stringify({
        version: 8,
        sources: { tiles: { type: 'vector' } },
        layers: [
            { id: 'water', type: 'fill' },
            { id: 'road', type: 'line' },
            { id: 'place-town', type: 'symbol' },
            { id: 'road-name', type: 'symbol' },
        ],
    });
    const result = JSON.parse(withoutMapLabels(style));
    expect(result.layers.map((layer: { id: string }) => layer.id)).toEqual(['water', 'road']);
    expect(result.sources).toEqual({ tiles: { type: 'vector' } });
    expect(result.version).toBe(8);
});

test('keeps a style that has no layers list', () => {
    expect(JSON.parse(withoutMapLabels('{"version":8}')).layers).toEqual([]);
});
