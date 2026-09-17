import { CoffeeTree, CoffeeTreeJSON } from "../../types/GISTypes";
import { USE_MOCK_DATA } from "../../utils/loadEnv";
import coffeeMarkers from "./__fixtures__/cofffeTrees.json";

export function getCoffeeMarkers(farmId: string): CoffeeTree[] {

    // TODO connect this to the backend later on, once endpoints are added in
    if (!USE_MOCK_DATA) return [];

    const rawData = coffeeMarkers as CoffeeTreeJSON[];
    return rawData
        .filter(tree => String(tree.farmId) === farmId)
        .map(toCoffeeTree);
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