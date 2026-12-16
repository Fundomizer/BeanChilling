import type { OutboxStatus } from "../services/offline/outbox"
import type { LeafAttribute } from "../constants/leafAttributes"

export type MapStyle = {
    name: string,
    URL: string,
    /** Material Design icon shown on the map's style button */
    icon: string,
}

/**
 * Optional measurements for profiling a tree ("More tree details"); null or
 * absent when not recorded. Names match the API's camelCase fields.
 */
export type TreeTraits = {
    heightCm?: number | null,
    canopyCm?: number | null,
    vigor?: 'low' | 'medium' | 'high' | null,
    firstFloweringMonths?: number | null,
    firstFruitingMonths?: number | null,
    yieldPerTreeKg?: number | null,
    notes?: string | null,
}

export type CoffeeTree = TreeTraits & {
    coordinates: [number, number],
    /** Reverse-geocoded from `coordinates`; null wherever the geocoder has nothing to say about it. */
    address?: string | null,
    id: string | number, // TODO change this to its proper variable type later on
    /** What the owner called it; blank when they didn't (then see treeLabel). */
    name: string,
    coffeeType: "arabica" | "robusta",
    farm: string,
    farmId: string | number, // TODO change this to its proper variable type later on
    /** null when nobody knows it: a planting date is never guessed */
    datePlanted: Date | null,
    dateDocumented: Date,
    treeAge: string,
    /** Set while it's saved on the phone but not on the server yet. */
    syncState?: OutboxStatus,
    /** Photos taken offline, shown from the phone until they're uploaded. */
    localTreePhoto?: string,
    localLeafPhoto?: string,
    qrCode?: string,
    /** Readable ID such as SCP-01-A001, given by the server on sync; absent while the tree is only on the phone. */
    displayId?: string | null,

    /** Relative API URLs for the photographs in Dropbox; see services/photos/photoStorage.ts. */
    treePhotoUrl?: string | null,
    leafPhotoUrl?: string | null,
    /** What was ticked about the leaf; see constants/leafAttributes.ts. */
    leafAttributes?: LeafAttribute[],
    /** This tree's number in its variety's count (the 001 of SCP-01-A001). */
    treeNumber?: number | null,
    /** The leaf classifier's Arabica share (0-100) when the tree was added; null without a scan. */
    aiArabicaPct?: number | null,
    /** False while the variety is only the AI's guess ("Not sure" on Add tree); see Trees to confirm. */
    varietyConfirmed?: boolean,
}

/**
 * Coffee Tree type for importing mock data from json file from fixtures
 */
export type CoffeeTreeJSON = TreeTraits & {
    coordinates: number[];
    address?: string | null;
    /** A string ("local-...") for a tree added offline and not uploaded yet. */
    id: number | string;
    name: string | null;
    coffeeType: string;
    farm: string;
    farmId: number;
    datePlanted: string | null;
    dateDocumented: string;
    treeAge: string;
    qrCode?: string;
    displayId?: string | null;
    treePhotoUrl?: string | null;
    leafPhotoUrl?: string | null;
    leafAttributes?: string[];
    treeNumber?: number | null;
    aiArabicaPct?: number | null;
    varietyConfirmed?: boolean;
    syncState?: OutboxStatus;
    localTreePhoto?: string;
    localLeafPhoto?: string;
}
