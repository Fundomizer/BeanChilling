export interface Farm {
    id: string,
    ownerId: string,
    ownerName: string,
    treeCount: number,
    coords: string | [number, number],
    name: string,
    altitude: string,
    processes: string,
    size: string,
}