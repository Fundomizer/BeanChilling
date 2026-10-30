import type { OutboxStatus } from "../services/offline/outbox"
import type { LeafAttribute } from "../constants/leafAttributes"

export type MapStyle = {
    name: string,
    URL: string,
    /** Material Design icon shown on the map's style button */
    icon: string,
}

export type CoffeeTree = {
    coordinates: [number, number],
    /** Reverse-geocoded from `coordinates`; null wherever the geocoder has nothing to say about it. */
    address?: string | null,
    id: string | number, // TODO change this to its proper variable type later on
    name: string,
    coffeeType: "arabica" | "robusta",
    farm: string,
    farmId: string | number, // TODO change this to its proper variable type later on
    datePlanted: Date,
    dateDocumented: Date,
    treeAge: string,
    /** Set while it's saved on the phone but not on the server yet. */
    syncState?: OutboxStatus,
    /** Photos taken offline, shown from the phone until they're uploaded. */
    localTreePhoto?: string,
    localLeafPhoto?: string,
    qrCode?: string,
    /** Readable ID such as SCP-01-T001, given by the server on sync; absent while the tree is only on the phone. */
    displayId?: string | null,

    /** Relative API URLs for the photographs in Dropbox; see services/photos/photoStorage.ts. */
    treePhotoUrl?: string | null,
    leafPhotoUrl?: string | null,
    /** What was ticked about the leaf; see constants/leafAttributes.ts. */
    leafAttributes?: LeafAttribute[],
}

/**
 * Coffee Tree type for importing mock data from json file from fixtures
 */
export type CoffeeTreeJSON = {
    coordinates: number[];
    address?: string | null;
    /** A string ("local-...") for a tree added offline and not uploaded yet. */
    id: number | string;
    name: string;
    coffeeType: string;
    farm: string;
    farmId: number;
    datePlanted: string;
    dateDocumented: string;
    treeAge: string;
    qrCode?: string;
    displayId?: string | null;
    treePhotoUrl?: string | null;
    leafPhotoUrl?: string | null;
    leafAttributes?: string[];
    syncState?: OutboxStatus;
    localTreePhoto?: string;
    localLeafPhoto?: string;
}
