import type { Farm, FarmDto } from "@/types/farms";
import { apiFetch } from "./client";


function toFarm(dto: FarmDto): Farm {
    return {
        id: dto.farm_id,
        coords: dto.coordinates,
        name: dto.name,
        ownerName: dto.owner,
        treeCount: dto.tree_count,
        ownerId: dto.owner_id
    }
}

export async function getFarms(): Promise<Farm[]> {

    const response = await apiFetch<{ farms: FarmDto[] }>(
        "/admin/management/farms",
        { method: "GET" },
        { auth: false }
    )

    return response.farms.map(toFarm)
}