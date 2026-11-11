import { HarvestEstimateDto } from '../services/harvest/getHarvestSummary'

/**
 * How far a farm is from its first harvest estimate, and the words for it.
 * Empty states say what is missing and what fills it, so nobody is left
 * reading "Not enough data yet" with nothing to do about it.
 */
export interface EstimateProgress {
    /** Finished seasons logged so far, never more than `needed` */
    finished: number
    /** Finished seasons the estimate needs */
    needed: number
    /** Seasons still to go, at least 1 */
    missing: number
}

/** Who is reading: the owner can log harvests, a roaster can only wait. */
export type EstimateAudience = 'owner' | 'roaster'

/** The progress behind a waiting estimate, or null once there is one. */
export function estimateProgress(estimate: HarvestEstimateDto | undefined | null): EstimateProgress | null {
    if (!estimate || estimate.status === 'estimated') return null
    const needed = Math.max(estimate.seasons_needed, 1)
    const finished = Math.min(Math.max(estimate.seasons_added ?? estimate.closed_seasons, 0), needed)
    return { finished, needed, missing: Math.max(needed - finished, 1) }
}

function seasons(count: number): string {
    return `${count} ${count === 1 ? 'season' : 'seasons'}`
}

/*
 * Wording (Figma redesign, Nov 11): users read "2 seasons to go" as "wait two
 * more seasons". The estimate needs harvests from 2 seasons, and past ones
 * can be added now, so the words say what to add, not how long to wait.
 */

/** "Add harvests from 2 seasons to see how much you can expect next" */
export function estimateWaitingTitle(progress: EstimateProgress): string {
    return progress.finished === 0
        ? `Add harvests from ${seasons(progress.needed)} to see how much you can expect next`
        : `Add harvests from ${progress.missing} more ${progress.missing === 1 ? 'season' : 'seasons'} to see how much you can expect next`
}

/** "1 of 2 harvest seasons added": short enough for a Home farm card */
export function estimateWaitingShort(progress: EstimateProgress): string {
    return estimateTallyLabel(progress)
}

/** "1 of 2 harvest seasons added", the label beside the tally. */
export function estimateTallyLabel(progress: EstimateProgress): string {
    return `${progress.finished} of ${progress.needed} harvest ${progress.needed === 1 ? 'season' : 'seasons'} added`
}

/**
 * What fills the gap. The owner is pointed at past harvests, the quickest
 * way to an estimate; a roaster is told what the estimate is waiting for.
 */
export function estimateWaitingDetail(progress: EstimateProgress, audience: EstimateAudience): string {
    if (audience === 'roaster') {
        return progress.finished === 0
            ? `The estimate appears once the owner has logged harvests from ${seasons(progress.needed)}. Until then, the latest recorded harvest is below.`
            : `The owner has logged harvests from ${progress.finished} of the ${seasons(progress.needed)} it needs. The estimate appears once ${progress.missing === 1 ? 'one more season is added' : `${progress.missing} more are added`}.`
    }
    return 'Harvests picked within 3 months of each other are one season. Have records from past years? Add them now. No need to wait.'
}

/** The one line on a farm card: "Next harvest: 1 of 2 harvest seasons added" */
export function estimateWaitingLine(progress: EstimateProgress): string {
    return `Next harvest: ${estimateTallyLabel(progress)}`
}
