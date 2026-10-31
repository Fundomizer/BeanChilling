import { farmsWithLabels, labelWidth, projectToPoints } from '../src/utils/farmLabelLayout';
import { FARM_FIT_MAX_ZOOM, farmsShowingTrees, TREES_FROM_ZOOM } from '../src/utils/farmMapTrees';

// Roughly where the snapshot farms are: three within a few hundred metres in
// Baguio, and Sagada Ridge about 45 km north
const KAPETILYO = { id: '17', name: 'Kapetilyo Farm', code: 'KF-01', coordinates: [120.5935, 16.4105] as [number, number], treeCount: 3 }
const MY_FARM = { id: '22', name: 'My farm', code: 'MF-01', coordinates: [120.5885, 16.4219] as [number, number], treeCount: 2 }
const TEST = { id: '21', name: 'Test', code: 'T-02', coordinates: [120.5912, 16.4140] as [number, number], treeCount: 1 }
const SAGADA = { id: '23', name: 'Sagada Ridge Coffee Farm', code: 'SRCF-01', coordinates: [120.8500, 16.8000] as [number, number], treeCount: 12 }
const FARMS = [KAPETILYO, MY_FARM, TEST, SAGADA]

test('projection: a farm further east and north lands right of and above another', () => {
    const a = projectToPoints(KAPETILYO.coordinates, 12)
    const b = projectToPoints(SAGADA.coordinates, 12)
    expect(b.x).toBeGreaterThan(a.x)
    expect(b.y).toBeLessThan(a.y)
})

test('zoomed out, crowded farms become pins and the farm with most trees keeps its label', () => {
    const labelled = farmsWithLabels(FARMS, 9)
    expect(labelled.has('23')).toBe(true) // far from the others
    expect(labelled.has('17')).toBe(true) // most trees of the Baguio three
    expect(labelled.has('22')).toBe(false)
    expect(labelled.has('21')).toBe(false)
})

test('the farm the user picked always gets its label', () => {
    const labelled = farmsWithLabels(FARMS, 9, '21')
    expect(labelled.has('21')).toBe(true)
    expect(labelled.has('17')).toBe(false) // it would now sit on the picked one
})

test('zoomed in far enough, every farm has room for its label', () => {
    expect(farmsWithLabels(FARMS, 17).size).toBe(4)
})

test('no two labels overlap at any zoom', () => {
    for (let zoom = 6; zoom <= 17; zoom += 0.5) {
        const labelled = FARMS.filter((farm) => farmsWithLabels(FARMS, zoom).has(farm.id))
        const boxes = labelled.map((farm) => {
            const { x, y } = projectToPoints(farm.coordinates, zoom)
            const half = labelWidth(farm.name, farm.code) / 2
            return { left: x - half, right: x + half, top: y - 13, bottom: y + 13 }
        })
        for (let i = 0; i < boxes.length; i++) {
            for (let j = i + 1; j < boxes.length; j++) {
                const a = boxes[i], b = boxes[j]
                const overlap = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
                expect(overlap).toBe(false)
            }
        }
    }
})

test('a larger font size needs more room', () => {
    expect(labelWidth('My farm', 'MF-01', 1.5)).toBeGreaterThan(labelWidth('My farm', 'MF-01'))
})

describe('trees on the all-farms map', () => {
    const ids = ['17', '22', '23']

    test('zoomed out, only the tapped farm shows its trees', () => {
        expect(farmsShowingTrees(ids, 12, null)).toEqual([])
        expect(farmsShowingTrees(ids, 12, '23')).toEqual(['23'])
        expect(farmsShowingTrees(ids, 12, 'gone')).toEqual([])
    })

    test('close in, every farm shows its trees', () => {
        expect(farmsShowingTrees(ids, TREES_FROM_ZOOM, null)).toEqual(ids)
    })

    test('the fit may zoom close enough for trees 2 to 3 m apart to separate', () => {
        expect(FARM_FIT_MAX_ZOOM).toBeGreaterThanOrEqual(20)
    })
})
