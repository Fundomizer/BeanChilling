import { harvestSummaryFromRecords, latestRecordedSeason, pickedSoFar } from '../src/utils/harvestSeasons';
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
        expect(season).toMatchObject({ start: '2026-03-05', end: '2026-03-25', kg: 100 })
    })

    test('only the farm asked about, and nothing for a farm with no records', () => {
        const records = [record('2', '2026-05-01', '10')]
        expect(latestRecordedSeason(records, '1')).toBeNull()
        expect(latestRecordedSeason(records, '2')?.kg).toBe(10)
    })
})

describe('Harvest summary from the owner\'s records (same rules as the server)', () => {
    const TODAY = '2026-10-29'

    test('two finished seasons: range and a period a year later (Figma Oval Farm)', () => {
        const summary = harvestSummaryFromRecords([
            record('1', '2025-05-06', '420'), record('1', '2026-04-20', '180'), record('1', '2026-05-18', '320'),
        ], '1', TODAY)
        expect(summary.estimate).toMatchObject({
            status: 'estimated', low_kg: 420, high_kg: 500, expected_start: '2027-04-20', expected_end: '2027-05-18', last_season_kg: 500,
        })
        expect(summary.latest_harvest).toEqual({ harvest_date: '2026-05-18', quantity_kg: 320 })
    })

    test('a harvest just logged counts as 1 season added, not 0 (user feedback "still 0/2")', () => {
        const summary = harvestSummaryFromRecords([record('1', '2026-10-20', '120')], '1', TODAY)
        expect(summary.estimate).toMatchObject({ status: 'not_enough_data', seasons_added: 1, seasons_needed: 2 })
    })

    test('two harvests in one season are one season added', () => {
        const summary = harvestSummaryFromRecords([record('1', '2026-09-01', '100'), record('1', '2026-10-20', '120')], '1', TODAY)
        expect(summary.estimate).toMatchObject({ seasons_added: 1 })
    })

    test('one finished and one running season give an estimate', () => {
        const summary = harvestSummaryFromRecords([record('1', '2025-05-06', '420'), record('1', '2026-10-20', '180')], '1', TODAY)
        expect(summary.estimate).toMatchObject({ status: 'estimated', low_kg: 180, high_kg: 420 })
    })

    test('with two finished seasons the running one is left out of the estimate but shown as picked so far', () => {
        const records = [record('1', '2024-05-01', '300'), record('1', '2025-05-01', '400'), record('1', '2026-10-01', '50')]
        expect(harvestSummaryFromRecords(records, '1', TODAY).estimate).toMatchObject({ low_kg: 300, high_kg: 400 })
        expect(pickedSoFar(records, '1', TODAY)).toBe(50)
        expect(pickedSoFar(records.slice(0, 2), '1', TODAY)).toBeNull()
    })
})

describe('Harvest summary per variety', () => {
    test('uses the kg logged per variety, and splits older records by tree share', () => {
        const split = (date: string, a: string, r: string) => ({ ...record('1', date, String(Number(a) + Number(r))), arabicaKg: a, robustaKg: r })
        const summary = harvestSummaryFromRecords([split('2025-05-06', '60', '120'), split('2026-05-06', '80', '100')], '1', '2026-11-01', { arabica: 40, robusta: 80 })
        expect(summary.by_variety?.arabica?.estimate).toMatchObject({ low_kg: 60, high_kg: 80 })
        expect(summary.by_variety?.robusta?.estimate).toMatchObject({ low_kg: 100, high_kg: 120 })
        const old = harvestSummaryFromRecords([record('1', '2026-05-06', '90')], '1', '2026-11-01', { arabica: 1, robusta: 2 })
        expect(old.by_variety?.robusta?.latest_harvest?.quantity_kg).toBe(60)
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
