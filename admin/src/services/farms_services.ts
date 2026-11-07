import type { Farm, FarmDto } from "@/types/farms";
import { apiFetch } from "./client_services";


function toFarm(dto: FarmDto): Farm {
    return {
        id: dto.farm_id,
        coords: dto.coordinates,
        name: dto.name,
        ownerName: dto.owner,
        treeCount: dto.tree_count,
        ownerId: dto.owner_id,
        address: dto.address,
    }
}

export async function getFarms(): Promise<Farm[]> {

    const response = await apiFetch<{ farms: FarmDto[] }>(
        "/admin/management/farms",
        { method: "GET" },
    )

    return response.farms.map(toFarm)
}

export async function getFarmDetails(farmId: string | number): Promise<Farm> {
    const response = await apiFetch<{ farm: FarmDto }>(
        `/admin/management/farms/${farmId}`,
        {
            method: "GET",
        }
    )
    return toFarm(response.farm)
}
