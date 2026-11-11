import { CoffeeTree, TreeTraits } from "../types/GISTypes";

/** What to show as the tree's ID: the server-assigned code, or a queue note for a tree not uploaded yet. */
export function treeIdLabel(tree: Pick<CoffeeTree, 'displayId' | 'syncState'>): string | null {
    if (tree.displayId) return tree.displayId;
    return tree.syncState ? 'ID assigned after upload (in queue)' : null;
}

/**
 * What a roaster's map pin shows: the variety letter and the tree's number
 * from its display ID ("SCP-01-R003" -> "R3"; Arabica and Robusta are
 * counted separately on each farm). Older "-T003" IDs still read. Just the letter
 * while the tree has no ID yet.
 */
export function treePinLabel(tree: Pick<CoffeeTree, 'displayId' | 'coffeeType'>): string {
    const letter = tree.coffeeType === 'robusta' ? 'R' : 'A';
    const match = /-[ART](\d+)$/.exec(tree.displayId ?? '');
    return match ? `${letter}${Number(match[1])}` : letter;
}

/**
 * What to call a tree in words: the name the owner gave it, or -- the name
 * being optional -- its ID, or its variety while it has no ID yet.
 */
export function treeLabel(tree: Pick<CoffeeTree, 'name' | 'displayId' | 'coffeeType'>): string {
    return tree.name?.trim() || tree.displayId || (tree.coffeeType === 'robusta' ? 'Robusta tree' : 'Arabica tree');
}

/**
 * The owner's name for a tree, shown with its ID on the tree page and in the
 * Trees list; null when it has none (or it is just the ID). Before this the
 * name was only visible in Edit tree (QA 2026-11-09, B8).
 */
export function treeNameLine(tree: Pick<CoffeeTree, 'name' | 'displayId'>): string | null {
    const name = tree.name?.trim()
    return name && name !== tree.displayId ? name : null
}

/** The recorded "More tree details" as fact rows; nothing for a blank field. */
export function treeTraitFacts(tree: TreeTraits): { label: string; value: string }[] {
    const rows: [string, number | string | null | undefined, string][] = [
        ['Height', tree.heightCm, ' cm'],
        ['Canopy width', tree.canopyCm, ' cm'],
        ['Vigor', tree.vigor ? tree.vigor[0].toUpperCase() + tree.vigor.slice(1) : null, ''],
        ['Age at first flowering', tree.firstFloweringMonths, ' months'],
        ['Age at first fruiting', tree.firstFruitingMonths, ' months'],
        ['Yield per tree', tree.yieldPerTreeKg, ' kg'],
        ['Notes', tree.notes, ''],
    ]
    return rows
        .filter(([, value]) => value !== null && value !== undefined && value !== '')
        .map(([label, value, unit]) => ({ label, value: `${value}${unit}` }))
}
