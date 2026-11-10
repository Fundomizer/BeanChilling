import type { Farm, FarmDto, FarmTreesDto } from "@/types/farms";
import { apiFetch } from "./client_services";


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
    )

    return response.farms.map(toFarm)
}

/** A farm and every tree profile on it (paper Table 8, Objective 6). */
export async function getFarmTrees(farmId: string | number): Promise<FarmTreesDto> {
    return apiFetch<FarmTreesDto>(`/admin/management/farms/${farmId}/trees`, { method: "GET" })
}
