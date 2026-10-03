export interface farm {
    id: string,
    ownerId: string,
    ownderName: string,
    treeCount: number,
    coords: string | [number, number],
    name: string,
    altitude: string,
    processes: string,
    size: string,
}