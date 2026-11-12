import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import EmptyState from '../src/components/common/EmptyState';
import HarvestEstimateCard from '../src/components/farm/HarvestEstimateCard';
import { HarvestSummaryDto } from '../src/services/harvest/getHarvestSummary';
import {
    estimateProgress,
    estimateTallyLabel,
    estimateWaitingDetail,
    estimateWaitingLine,
    estimateWaitingShort,
    estimateWaitingTitle,
} from '../src/utils/estimateProgress';

/** PM feedback: "Not enough data yet" said nothing about what was missing or how to fill it. */

function waitingSummary(closed: number, needed = 2): HarvestSummaryDto {
    return {
        farm_id: 1,
        latest_harvest: closed > 0 ? { harvest_date: '2026-05-01', quantity_kg: 120 } : null,
        estimate: { status: 'not_enough_data', closed_seasons: closed, seasons_needed: needed },
    }
}

function texts(tree: ReactTestRenderer.ReactTestRenderer): string[] {
    return tree.root.findAll((node) => (node.type as unknown) === 'Text')
        .map((node) => ([] as unknown[]).concat(node.props.children).join(''))
}

function render(element: React.ReactElement) {
    let tree!: ReactTestRenderer.ReactTestRenderer
    ReactTestRenderer.act(() => { tree = ReactTestRenderer.create(element) })
    return tree
}

describe('estimate progress', () => {
    test('is null once there is an estimate', () => {
        expect(estimateProgress({
            status: 'estimated', unit: 'kg', low_kg: 1, high_kg: 2,
            expected_start: '2027-04-01', expected_end: '2027-05-01', last_season_kg: 1,
        })).toBeNull()
        expect(estimateProgress(undefined)).toBeNull()
    })

    test('counts the seasons still to go', () => {
        expect(estimateProgress(waitingSummary(1).estimate)).toEqual({ finished: 1, needed: 2, missing: 1 })
        expect(estimateProgress(waitingSummary(0).estimate)).toEqual({ finished: 0, needed: 2, missing: 2 })
    })

    test('never says 0 to go or more finished than needed', () => {
        expect(estimateProgress(waitingSummary(5).estimate)).toEqual({ finished: 2, needed: 2, missing: 1 })
    })

    test('says what is missing, not "not enough data"', () => {
        const one = estimateProgress(waitingSummary(1).estimate)!
        const none = estimateProgress(waitingSummary(0).estimate)!
        expect(estimateWaitingTitle(one)).toBe('Add harvests from 1 more season to see how much you can expect next')
        expect(estimateWaitingTitle(none)).toBe('Add harvests from 2 seasons to see how much you can expect next')
        expect(estimateTallyLabel(one)).toBe('1 of 2 harvest seasons added')
        expect(estimateWaitingShort(none)).toBe('0 of 2 harvest seasons added')
        // Users read "2 seasons to go" as "wait two seasons" (feedback, Nov 11)
        expect(estimateWaitingShort(none)).not.toContain('to go')
        expect(estimateWaitingLine(none)).toBe('Next harvest: 0 of 2 harvest seasons added')
        for (const line of [estimateWaitingTitle(one), estimateWaitingLine(one), estimateWaitingDetail(one, 'owner'), estimateWaitingDetail(one, 'roaster')]) {
            expect(line.toLowerCase()).not.toContain('not enough data')
        }
    })

    test('a roaster is told what it waits for, with the right count', () => {
        const progress = estimateProgress(waitingSummary(1, 3).estimate)!
        expect(estimateWaitingDetail(progress, 'roaster')).toBe(
            'The owner has logged harvests from 1 of the 3 seasons it needs. The estimate appears once 2 more are added.')
    })
})

describe('EmptyState', () => {
    test('shows the tally, detail and a button for each action', () => {
        const onPress = jest.fn()
        const tree = render(
            <EmptyState
                title="No harvests recorded yet"
                detail="Log each pick."
                progress={{ done: 1, total: 2, label: '1 of 2 seasons finished' }}
                actions={[{ label: 'Log a harvest', onPress }]}
            />,
        )
        expect(texts(tree)).toEqual(expect.arrayContaining(['No harvests recorded yet', 'Log each pick.', '1 of 2 seasons finished', 'Log a harvest']))
        expect(tree.root.findAllByProps({ testID: 'tally-done' }).filter((node) => typeof node.type === 'string')).toHaveLength(1)
        expect(tree.root.findAllByProps({ testID: 'tally-todo' }).filter((node) => typeof node.type === 'string')).toHaveLength(1)
        const button = tree.root.find((node) => node.props.accessibilityRole === 'button' && node.props.onPress)
        ReactTestRenderer.act(() => button.props.onPress())
        expect(onPress).toHaveBeenCalled()
    })
})

describe('HarvestEstimateCard while waiting', () => {
    test('offers the owner a past harvest and the explainer', () => {
        const tree = render(
            <HarvestEstimateCard summary={waitingSummary(1)} onHowEstimated={jest.fn()} onAddPastHarvest={jest.fn()} />,
        )
        const shown = texts(tree)
        expect(shown).toEqual(expect.arrayContaining(['Add harvests from 1 more season to see how much you can expect next', 'Add a past harvest', 'How this is estimated']))
        expect(shown.join(' ').toLowerCase()).not.toContain('not enough data')
    })

    test('gives a roaster the explainer but no owner action', () => {
        const shown = texts(render(<HarvestEstimateCard summary={waitingSummary(0)} onHowEstimated={jest.fn()} />))
        expect(shown).toContain('How this is estimated')
        expect(shown).not.toContain('Add a past harvest')
    })
})
