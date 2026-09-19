/**
 * Works out the scale bar a map should draw at a given zoom.
 *
 * MapLibre styles are built on 512px tiles, so the world is 512 * 2^zoom
 * points wide. How much ground one point covers also narrows towards the
 * poles, which is why the latitude is part of the sum.
 */
const EARTH_CIRCUMFERENCE_METRES = 40075016.686;
const TILE_SIZE = 512;

/** The distances a scale bar is allowed to land on, so it reads as a round number. */
const SCALE_STEPS_METRES = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];

export function metresPerPoint(latitude: number, zoom: number): number {
    const shrinkTowardsPoles = Math.cos((latitude * Math.PI) / 180);
    return (EARTH_CIRCUMFERENCE_METRES * shrinkTowardsPoles) / (TILE_SIZE * 2 ** zoom);
}

/**
 * Picks the widest round distance that still fits inside `maxWidth`, and
 * returns how wide to draw it.
 */
export function scaleBarFor(latitude: number, zoom: number, maxWidth: number) {
    const perPoint = metresPerPoint(latitude, zoom);
    const largestThatFits = SCALE_STEPS_METRES.filter((metres) => metres / perPoint <= maxWidth)

    const metres = largestThatFits.length
        ? largestThatFits[largestThatFits.length - 1]
        : SCALE_STEPS_METRES[0]

    return {
        label: metres >= 1000 ? `${metres / 1000}km` : `${metres}m`,
        width: Math.round(metres / perPoint),
    }
}
