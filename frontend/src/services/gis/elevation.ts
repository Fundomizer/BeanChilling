const ELEVATION_URL = "https://api.open-meteo.com/v1/elevation";

type ElevationResponseDto = {
    elevation?: number[],
}

/**
 * The ground height, in whole metres above sea level, at a coordinate, so the
 * farm form can fill in the farm's altitude once the location is set instead
 * of asking the owner for a number they rarely know by heart.
 *
 * Open-Meteo reads it off a 90 m elevation model and needs no key. The phone's
 * own GPS altitude is not used: it is often tens of metres out and is not
 * measured from sea level.
 *
 * Returns null when the service has no height for the point (the sea, or a
 * failed response), so the owner can still type one.
 */
export async function getElevationForCoordinates(
    coordinates: [number, number],
    signal?: AbortSignal,
): Promise<number | null> {
    const [longitude, latitude] = coordinates;
    const response = await fetch(`${ELEVATION_URL}?latitude=${latitude}&longitude=${longitude}`, { signal });

    if (!response.ok) return null;

    const body = await response.json() as ElevationResponseDto;
    const metres = body.elevation?.[0];

    return typeof metres === "number" && Number.isFinite(metres) && metres > 0 ? Math.round(metres) : null;
}
