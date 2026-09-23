import { emptyFarm, validateFarm } from '../src/types/FarmTypes';

function completeFarm() {
    return {
        ...emptyFarm(),
        name: 'Lantapan Plot B',
        ownerName: 'Maria Santos',
        address: 'Lantapan, Bukidnon',
        coordinates: [125.0229, 7.9983] as [number, number],
    };
}

test('a blank Add Farm screen is missing all four required fields', () => {
    expect(validateFarm(emptyFarm())).toEqual({
        name: 'Farm name is required',
        ownerName: 'Farm owner is required',
        address: 'Address is required',
        coordinates: 'Location is required',
    });
});

test('a fully filled farm has nothing to report', () => {
    expect(validateFarm(completeFarm())).toEqual({});
});

test('whitespace does not count as filling a field in', () => {
    expect(validateFarm({ ...completeFarm(), name: '   ' }).name).toBe('Farm name is required');
});

test('permissions and farming practices stay optional', () => {
    // Lantapan Plot B ships with an empty permissions list, so requiring it
    // would make an existing farm impossible to save
    const farm = { ...completeFarm(), permissions: [], farmingPractices: '' };

    expect(validateFarm(farm)).toEqual({});
});

test('a farm with no coordinates is the one the fixture farms hit', () => {
    const { coordinates, ...withoutLocation } = completeFarm();

    expect(validateFarm(withoutLocation as ReturnType<typeof completeFarm>)).toEqual({
        coordinates: 'Location is required',
    });
});

test('reports every missing field at once, not just the first', () => {
    const half = { ...emptyFarm(), name: 'Sagada Plot' };

    expect(Object.keys(validateFarm(half)).sort()).toEqual(['address', 'coordinates', 'ownerName']);
});
