export interface Farm {
    id: string | number,
    ownerId: string | number,
    ownerName: string,
    treeCount: number,
    coords: string | [number, number],
    name: string,
    altitude?: string,
    processes?: string,
    size?: string,
    address?: string
    bounds?: LngLat[]
}

export interface FarmDto {
    address: string,
    coordinates: [
        number,
        number
    ],
    farm_id: number,
    name: string,
    owner_id: number,
    owner: string,
    tree_count: number,
    boundary?: LngLat[]
}

export interface CoffeeTree {
    id: string | number,
    name: string | null,
    type: CoffeeTreeTypes,
    leafAttributes: string[],
    coordinates: [number, number],
    datePlanted: string,
    age: number,
    treeNumber: number,
    leafImagePath?: string,
    treeImagePath?: string,
    qrCode?: string,
    displayId: string | null,
    dateDocumented: string | null,
    address: string | null,
    notes: string | null,
}

export type CoffeeTreeTypes = "arabica" | "robusta"

export interface CoffeeTreeDto {
    tree_id: string | number,
    name: string | null,
    type: CoffeeTreeTypes,
    leaf_attributes: string[],
    coordinates: [number, number],
    date_planted: string,
    age: number,
    tree_number: number,
    leaf_photo_path?: string,
    tree_photo_path?: string,
    qr_code?: string,
    display_id: string | null,
    date_documented: string | null,
    address: string | null,
    notes: string | null,
}

export type LngLat = [number, number];