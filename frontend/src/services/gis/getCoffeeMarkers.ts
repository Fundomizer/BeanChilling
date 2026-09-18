import { CoffeeTree, CoffeeTreeJSON } from "../../types/GISTypes";
import { USE_MOCK_DATA } from "../../utils/loadEnv";
import coffeeMarkers from "./__fixtures__/cofffeTrees.json";

// The bounds MapLibre accepts for a [longitude, latitude] pair
const MAX_LONGITUDE = 180
const MAX_LATITUDE = 90

export function getCoffeeMarkers(farmId: string): CoffeeTree[] {

    // TODO connect this to the backend later on, once endpoints are added in
    if (!USE_MOCK_DATA) return [];

    // TODO farmId 3 (Sagada Sunrise Farm) is not in farms.json, so trees 21-24
    // are pointing at a farm that does not exist. saveFarm hands out id 3 to the
    // next farm added, and that farm ends up showing these trees. Either add the
    // farm to farms.json or drop the trees here.
    // TODO trees 21, 22 and 24 still have Bukidnon coordinates, not Sagada ones
    const rawData = coffeeMarkers as CoffeeTreeJSON[];
    return rawData
        .filter(tree => String(tree.farmId) === farmId)
        .map(toCoffeeTree)
        .filter(hasValidCoordinates);
}

/**
 * MapLibre validates coordinates natively, and an out-of-range latitude aborts
 * the whole app instead of raising a JS error - so a record with swapped or
 * malformed coordinates is dropped before it can reach the map.
 */
function hasValidCoordinates(tree: CoffeeTree): boolean {
    const [longitude, latitude] = tree.coordinates;
    return Math.abs(longitude) <= MAX_LONGITUDE && Math.abs(latitude) <= MAX_LATITUDE;
}

/**
 * Saves a new or existing CoffeeTree object. 
 * The CoffeeTree object can either be a fresh and new record,
 * or a modified or edited record.
 * @param coffee The CoffeeTree object to save
 */
export function saveCoffeeTree(coffee: CoffeeTree) {
    // TODO implement business logic here
}

export function deleteCoffeeTree(coffeeID: string) {
    // TODO implement business logic here
}

/**
 * Convert a JSON read object into `CoffeeTree`
 * @param raw The JSON body containing the CoffeeTree object properties
 * @returns 
 */
function toCoffeeTree(raw: CoffeeTreeJSON): CoffeeTree {
    return {
        ...raw,
        coordinates: [raw.coordinates[0], raw.coordinates[1]],
        coffeeType: raw.coffeeType as CoffeeTree['coffeeType'],
        healthStatus: raw.healthStatus as CoffeeTree['healthStatus'],
        datePlanted: new Date(raw.datePlanted),
        dateDocumented: new Date(raw.dateDocumented),
    };
}