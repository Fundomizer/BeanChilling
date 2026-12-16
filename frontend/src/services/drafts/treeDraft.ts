import AsyncStorage from '@react-native-async-storage/async-storage';
import { CoffeeTree } from '../../types/GISTypes';

/**
 * An unfinished tree, kept on the phone (Figma redesign row 2: "Keep as
 * draft"). Photos and the pin take the most effort to get, so leaving Add
 * tree half way, on purpose or by tapping another tab, never loses them:
 * Home and Add tree then offer Continue or Discard. One draft at a time.
 */
export type TreeDraft = {
    farmId: string
    farmName: string
    farmCode?: string
    /** 1 photos, 2 location, 3 details: where Continue picks up */
    step: 1 | 2 | 3
    treePhotoUri?: string
    leafPhotoUri?: string
    coordinates?: [number, number]
    /** GPS accuracy in metres when the pin came from the phone */
    accuracy?: number | null
    variety?: CoffeeTree['coffeeType']
    /** The leaf scan's confidence for its pick, 0-1 */
    confidence?: number
    /** What the leaf scan picked; older drafts left it out, when it was `variety` */
    suggestedVariety?: CoffeeTree['coffeeType']
    /** True once the owner tapped Arabica or Robusta; false keeps "Not sure" (the AI guess) */
    varietyConfirmed?: boolean
    /** ISO date or '' */
    datePlanted?: string
    /** ISO time the draft was last saved */
    savedAt: string
}

const KEY = 'beanchilling.treeDraft.v1'
type Listener = (draft: TreeDraft | null) => void
const listeners = new Set<Listener>()
let cached: TreeDraft | null | undefined

export async function getTreeDraft(): Promise<TreeDraft | null> {
    if (cached !== undefined) return cached
    try {
        const raw = await AsyncStorage.getItem(KEY)
        cached = raw ? (JSON.parse(raw) as TreeDraft) : null
    } catch {
        cached = null
    }
    return cached
}

export async function saveTreeDraft(draft: Omit<TreeDraft, 'savedAt'>): Promise<void> {
    cached = { ...draft, savedAt: new Date().toISOString() }
    listeners.forEach((listener) => listener(cached!))
    try {
        await AsyncStorage.setItem(KEY, JSON.stringify(cached))
    } catch {
        // Kept in memory for this session at least
    }
}

export async function clearTreeDraft(): Promise<void> {
    cached = null
    listeners.forEach((listener) => listener(null))
    try {
        await AsyncStorage.removeItem(KEY)
    } catch {
        // Nothing to do: the in-memory copy is already gone
    }
}

export function subscribeTreeDraft(listener: Listener): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
}

/** "photos and location saved" for a banner, from what the draft holds. */
export function draftProgressLabel(draft: TreeDraft): string {
    const parts = [
        draft.treePhotoUri || draft.leafPhotoUri ? 'photos' : null,
        draft.coordinates ? 'location' : null,
        draft.variety ? 'variety' : null,
    ].filter(Boolean) as string[]
    if (parts.length === 0) return 'nothing saved yet'
    const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
    return `${list} saved`
}
