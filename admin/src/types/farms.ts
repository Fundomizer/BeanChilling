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
    tree_count: number
}

/** One tree profile, as the API returns it (CoffeeTree.to_dict). */
export interface TreeProfileDto {
    id: number,
    displayId: string | null,
    name: string | null,
    coffeeType: "arabica" | "robusta",
    coordinates: [number | null, number | null],
    address: string | null,
    datePlanted: string | null,
    dateDocumented: string | null,
    qrCode: string,
    treePhotoUrl: string | null,
    leafPhotoUrl: string | null,
    leafAttributes: string[],
    notes: string | null,
}

export interface FarmTreesDto {
    farm: {
        farm_id: number,
        name: string,
        code: string | null,
        address: string,
        owner_id: number | null,
        owner: string | null,
        coordinates: [number, number] | null,
    },
    trees: TreeProfileDto[],
}
