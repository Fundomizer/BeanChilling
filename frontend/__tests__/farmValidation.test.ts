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

test('a blank Add Farm screen is missing all three required fields', () => {
    expect(validateFarm(emptyFarm())).toEqual({
        name: 'Enter the farm name.',
        address: 'Add the location first, or type the address.',
        coordinates: 'Add the location. Tap Use current location, or the pin to pick it on the map.',
    });
});

test('a fully filled farm has nothing to report', () => {
    expect(validateFarm(completeFarm())).toEqual({});
});

test('whitespace does not count as filling a field in', () => {
    expect(validateFarm({ ...completeFarm(), name: '   ' }).name).toBe('Enter the farm name.');
});

test('permissions and farming practices stay optional', () => {
    // Lantapan Plot B ships with an empty permissions list, so requiring it
    // would make an existing farm impossible to save
    const farm = { ...completeFarm(), permissions: [], farmingPractices: '' };

    expect(validateFarm(farm)).toEqual({});
});

test('a farm with no coordinates is the one the fixture farms hit', () => {
    const withoutLocation = { ...completeFarm(), coordinates: undefined };

    expect(validateFarm(withoutLocation)).toEqual({
        coordinates: 'Add the location. Tap Use current location, or the pin to pick it on the map.',
    });
});

test('reports every missing field at once, not just the first', () => {
    const half = { ...emptyFarm(), name: 'Sagada Plot' };

    expect(Object.keys(validateFarm(half)).sort()).toEqual(['address', 'coordinates']);
});
