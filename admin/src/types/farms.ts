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