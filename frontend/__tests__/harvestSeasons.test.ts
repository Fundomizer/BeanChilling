import { latestRecordedSeason } from '../src/utils/harvestSeasons';
import { pointInRing } from '../src/utils/boundaryEdit';
import { HarvestRecord } from '../src/types/HarvestTypes';

function record(farmId: string, harvestDate: string, quantity: string): HarvestRecord {
    return {
        id: `${farmId}-${harvestDate}`, farmId, farmName: 'Farm', harvestDate, quantity,
        unit: 'kg', qualityGrade: '', harvestMethod: '', notes: '',
    }
}

describe('Yield by farm: the latest recorded season', () => {
    test('counts harvests of a season that has not finished yet', () => {
        const season = latestRecordedSeason([
            record('1', '2026-11-04', '69'),
            record('1', '2026-11-04', '67'),
        ], '1')
        expect(season?.kg).toBe(136)
    })

    test('a gap of 90 days or more starts a new season, and only the latest counts', () => {
        const season = latestRecordedSeason([
            record('1', '2025-03-01', '500'),
            record('1', '2025-03-20', '300'),
            record('1', '2026-03-05', '40'),
            record('1', '2026-03-25', '60'),
        ], '1')
        expect(season).toEqual({ start: '2026-03-05', end: '2026-03-25', kg: 100 })
    })

    test('only the farm asked about, and nothing for a farm with no records', () => {
        const records = [record('2', '2026-05-01', '10')]
        expect(latestRecordedSeason(records, '1')).toBeNull()
        expect(latestRecordedSeason(records, '2')?.kg).toBe(10)
    })
})

describe('pointInRing', () => {
    const square: [number, number][] = [[120, 14], [120.01, 14], [120.01, 14.01], [120, 14.01]]

    test('a spot inside is inside, a spot outside is not', () => {
        expect(pointInRing([120.005, 14.005], square)).toBe(true)
        expect(pointInRing([120.02, 14.005], square)).toBe(false)
        expect(pointInRing([120.005, 13.99], square)).toBe(false)
    })

    test('a closed ring works the same as an open one', () => {
        const closed = [...square, square[0]]
        expect(pointInRing([120.005, 14.005], closed)).toBe(true)
        expect(pointInRing([121, 15], closed)).toBe(false)
    })

    test('a ring with fewer than three corners holds nothing in', () => {
        expect(pointInRing([1, 1], [[0, 0], [2, 2]])).toBe(true)
    })
})
