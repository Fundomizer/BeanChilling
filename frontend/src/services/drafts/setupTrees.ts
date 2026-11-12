import { CoffeeTree } from '../../types/GISTypes';

/**
 * Trees added during farm setup (Figma redesign row 6, step 2 "Trees"). The
 * farm doesn't exist on the server yet, so Add tree hands each tree here
 * instead of saving it, and farm setup saves them together with the farm.
 * Kept in memory only, for the one setup in progress.
 */
export type SetupTree = {
    key: number
    coffeeType: CoffeeTree['coffeeType']
    coordinates: [number, number]
    datePlanted: Date | null
    treePhotoUri?: string
    leafPhotoUri?: string
}

let trees: SetupTree[] = []
const listeners = new Set<(list: SetupTree[]) => void>()

function changed() {
    listeners.forEach((listener) => listener(trees))
}

export function getSetupTrees(): SetupTree[] {
    return trees
}

export function addSetupTree(tree: Omit<SetupTree, 'key'>): void {
    trees = [...trees, { ...tree, key: Date.now() + Math.random() }]
    changed()
}

export function removeSetupTree(key: number): void {
    trees = trees.filter((tree) => tree.key !== key)
    changed()
}

export function clearSetupTrees(): void {
    trees = []
    changed()
}

export function subscribeSetupTrees(listener: (list: SetupTree[]) => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
}
