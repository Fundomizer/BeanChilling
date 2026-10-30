import { CoffeeTree } from "../types/GISTypes";

/** What to show as the tree's ID: the server-assigned code, or a queue note for a tree not uploaded yet. */
export function treeIdLabel(tree: Pick<CoffeeTree, 'displayId' | 'syncState'>): string | null {
    if (tree.displayId) return tree.displayId;
    return tree.syncState ? 'ID assigned after upload (in queue)' : null;
}

/**
 * What a roaster's map pin shows: the variety letter and the tree's number
 * from its display ID ("SCP-01-T003" on a Robusta -> "R3"). Just the letter
 * while the tree has no ID yet.
 */
export function treePinLabel(tree: Pick<CoffeeTree, 'displayId' | 'coffeeType'>): string {
    const letter = tree.coffeeType === 'robusta' ? 'R' : 'A';
    const match = /-T(\d+)$/.exec(tree.displayId ?? '');
    return match ? `${letter}${Number(match[1])}` : letter;
}
