import { MAPTILER_VECTOR_MAP_KEY } from "../../utils/loadEnv";

const GEOCODING_URL = "https://api.maptiler.com/geocoding";

/**
 * MapTiler tags every result with the kind of place it is, most specific
 * first. A Philippine address reads "Municipality, Province", and the province
 * comes back as a county - except in cities that sit outside one, where the
 * region is the next step up.
 *
 * SETTLEMENT_TYPES is itself ordered most specific first: a rural farm
 * coordinate usually only has a municipality indexed, but wherever MapTiler
 * does have a street/neighbourhood-level hit for a coordinate (a real
 * concern the adviser raised -- "the exact address, not a vague one"), that
 * gets used instead of falling straight to the municipality.
 */
const SETTLEMENT_TYPES = ["address", "street", "neighbourhood", "locality", "municipality", "place"];
const PROVINCE_TYPES = ["county", "region"];

// Farms are all in the Philippines, and the search is far more useful for it
const SEARCH_COUNTRY = "ph";
const SEARCH_LIMIT = 5;

type GeocodingFeatureDto = {
    id: string,
    text: string,
    place_name: string,
    place_type: string[],
    center: [number, number],
}

/** A place the user can jump the map to. */
export type Place = {
    id: string,
    name: string,
    coordinates: [number, number],
}

type GeocodingResponseDto = {
    features?: GeocodingFeatureDto[],
}

/**
 * Names the place a coordinate falls in, so the farm form can fill its own
 * address once the user drops a pin or reads their GPS.
 *
 * TODO move this behind the Flask server, so the MapTiler key stops shipping
 * inside the app - same as the key getMapStyles uses
 */
export async function getAddressForCoordinates(
    coordinates: [number, number],
    signal?: AbortSignal,
): Promise<string | null> {
    if (!MAPTILER_VECTOR_MAP_KEY) return null;

    const [longitude, latitude] = coordinates;
    const response = await fetch(
        `${GEOCODING_URL}/${longitude},${latitude}.json?key=${MAPTILER_VECTOR_MAP_KEY}`,
        { signal },
    );

    if (!response.ok) return null;

    const body = await response.json() as GeocodingResponseDto;
    return toAddress(body.features ?? []);
}

/**
 * Builds the address out of the two results worth showing, and returns null
 * when the coordinate lands somewhere the map cannot name.
 */
function toAddress(features: GeocodingFeatureDto[]): string | null {
    const parts = [
        firstOfType(features, SETTLEMENT_TYPES),
        firstOfType(features, PROVINCE_TYPES),
    ].filter(Boolean);

    return parts.length ? parts.join(", ") : null;
}

function firstOfType(features: GeocodingFeatureDto[], types: string[]): string | null {
    for (const type of types) {
        const match = features.find((feature) => feature.place_type.includes(type));
        if (match) return match.text;
    }

    return null;
}


/**
 * Finds places by name, so the user can get the map near their farm before
 * pinning the exact spot. Searching beats panning: the map opens at a zoom
 * where a farm several towns away is a long drag.
 */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
    if (!MAPTILER_VECTOR_MAP_KEY || !query.trim()) return [];

    const response = await fetch(
        `${GEOCODING_URL}/${encodeURIComponent(query)}.json`
        + `?key=${MAPTILER_VECTOR_MAP_KEY}&country=${SEARCH_COUNTRY}&limit=${SEARCH_LIMIT}`,
        { signal },
    );

    if (!response.ok) return [];

    const body = await response.json() as GeocodingResponseDto;
    return (body.features ?? []).map(toPlace);
}

function toPlace(feature: GeocodingFeatureDto): Place {
    return {
        id: feature.id,
        name: feature.place_name,
        coordinates: [feature.center[0], feature.center[1]],
    };
}
