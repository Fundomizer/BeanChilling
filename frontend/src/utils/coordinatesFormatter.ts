/**
 * Renders a [longitude, latitude] pair the way the tree screens show it:
 * "16.4020°N 120.5990°E".
 *
 * Accepts null so a pin that has not been placed yet reads as a dash rather
 * than forcing every caller to guard.
 */
export function formatCoordinates(coordinates: [number, number] | null | undefined): string {
    if (!coordinates) return '—';

    const [lng, lat] = coordinates;
    const latDir = lat >= 0 ? 'N' : 'S';
    const lngDir = lng >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(4)}°${latDir} ${Math.abs(lng).toFixed(4)}°${lngDir}`;
}
