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
    const finished = Math.min(Math.max(estimate.closed_seasons, 0), needed)
    return { finished, needed, missing: Math.max(needed - finished, 1) }
}

function seasons(count: number): string {
    return `${count} ${count === 1 ? 'season' : 'seasons'}`
}

/** "Estimate after 1 more season" / "Estimate after 2 finished seasons" */
export function estimateWaitingTitle(progress: EstimateProgress): string {
    return progress.finished === 0
        ? `Estimate after ${progress.needed} finished ${progress.needed === 1 ? 'season' : 'seasons'}`
        : `Estimate after ${progress.missing} more ${progress.missing === 1 ? 'season' : 'seasons'}`
}

/** "1 season to go": short enough for Home's large serif under "Next harvest" */
export function estimateWaitingShort(progress: EstimateProgress): string {
    return `${progress.missing} ${progress.missing === 1 ? 'season' : 'seasons'} to go`
}

/** "1 of 2 seasons finished", the label beside the tally. */
export function estimateTallyLabel(progress: EstimateProgress): string {
    return `${progress.finished} of ${progress.needed} ${progress.needed === 1 ? 'season' : 'seasons'} finished`
}

/**
 * What fills the gap. The owner is pointed at past harvests, the quickest
 * way to an estimate; a roaster is told what the estimate is waiting for.
 */
export function estimateWaitingDetail(progress: EstimateProgress, audience: EstimateAudience): string {
    if (audience === 'roaster') {
        return progress.finished === 0
            ? `The estimate appears once the owner has logged ${seasons(progress.needed)} of harvests. Until then, the latest recorded harvest is below.`
            : `The owner has logged ${progress.finished} of the ${seasons(progress.needed)} it needs. The estimate appears once ${progress.missing === 1 ? 'the next one finishes' : `${progress.missing} more finish`}.`
    }
    return 'A season finishes 90 days after its last pick. Have records from earlier years? Add them and the estimate can appear right away.'
}

/** The one line on a farm card: "Next harvest: estimate after 1 more season" */
export function estimateWaitingLine(progress: EstimateProgress): string {
    return `Next harvest: estimate after ${progress.missing} more ${progress.missing === 1 ? 'season' : 'seasons'}`
}
