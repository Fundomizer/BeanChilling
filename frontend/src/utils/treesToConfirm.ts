import { CoffeeTree } from '../types/GISTypes';
import { Farm } from '../types/FarmTypes';

type Variety = CoffeeTree['coffeeType']

/**
 * At or above this, one tap accepts the AI's pick ("It's Arabica"). Below it
 * the row says Choose and opens the Confirm sheet, so a coin-flip guess is
 * never one tap away (Figma 667:1751, error prevention).
 */
export const QUICK_CONFIRM_MIN_PCT = 70

/** The AI's likelier variety and how sure it was of it (50-100). */
export function aiPick(tree: Pick<CoffeeTree, 'aiArabicaPct' | 'coffeeType'>): { variety: Variety; pct: number } | null {
    if (tree.aiArabicaPct == null) return null
    const arabica = Math.round(tree.aiArabicaPct)
    return arabica >= 50 ? { variety: 'arabica', pct: arabica } : { variety: 'robusta', pct: 100 - arabica }
}

/** The AI's share for one variety, 0-100, or null without a scan. */
export function aiShare(tree: Pick<CoffeeTree, 'aiArabicaPct'>, variety: Variety): number | null {
    if (tree.aiArabicaPct == null) return null
    const arabica = Math.round(tree.aiArabicaPct)
    return variety === 'arabica' ? arabica : 100 - arabica
}

export function varietyName(variety: Variety): string {
    return variety === 'robusta' ? 'Robusta' : 'Arabica'
}

/** "AI: 70% Arabica", or "AI: 50% Arabica, 50% Robusta" for a tie. */
export function aiGuessLine(tree: Pick<CoffeeTree, 'aiArabicaPct' | 'coffeeType'>): string {
    const pick = aiPick(tree)
    if (!pick) return 'No leaf scan'
    if (pick.pct === 50) return 'AI: 50% Arabica, 50% Robusta'
    return `AI: ${pick.pct}% ${varietyName(pick.variety)}`
}

export function canQuickConfirm(tree: Pick<CoffeeTree, 'aiArabicaPct' | 'coffeeType'>): boolean {
    const pick = aiPick(tree)
    return pick !== null && pick.pct >= QUICK_CONFIRM_MIN_PCT
}

/** How sure the AI was, for sorting: unscanned trees count as the least sure. */
function certainty(tree: CoffeeTree): number {
    return aiPick(tree)?.pct ?? 0
}

export type TreeGroup = { farm: Farm; trees: CoffeeTree[] }

/**
 * The trees still to confirm, by farm, least sure first inside each farm and
 * the farm holding the least sure tree first, so what most needs checking
 * comes first.
 */
export function groupTreesToConfirm(farms: Farm[], trees: CoffeeTree[]): TreeGroup[] {
    return farms
        .map((farm) => ({
            farm,
            trees: trees
                .filter((tree) => String(tree.farmId) === farm.id)
                .sort((a, b) => certainty(a) - certainty(b) || String(a.displayId ?? '').localeCompare(String(b.displayId ?? ''))),
        }))
        .filter((group) => group.trees.length > 0)
        .sort((a, b) => certainty(a.trees[0]) - certainty(b.trees[0]))
}

/**
 * The code a tree moves to when the owner confirms the other variety: the
 * farm's next free number of that variety (OF-01-A001 becomes OF-01-R013).
 * Null when the farm's counters aren't known.
 */
export function nextTreeCode(farm: Pick<Farm, 'code' | 'nextArabicaNumber' | 'nextRobustaNumber'> | undefined, variety: Variety): string | null {
    const number = variety === 'robusta' ? farm?.nextRobustaNumber : farm?.nextArabicaNumber
    if (!farm?.code || !number) return null
    return `${farm.code}-${variety === 'robusta' ? 'R' : 'A'}${String(number).padStart(3, '0')}`
}
