import type { CoffeeTree, CoffeeTreeDto, Farm, FarmDto } from "@/types/farms";
import { apiFetch } from "./client_services";
import type { HarvestRecord, HarvestRecordDto } from "@/types/harvestRecord";


function toFarm(dto: FarmDto): Farm {
    return {
        id: dto.farm_id,
        coords: dto.coordinates,
        name: dto.name,
        ownerName: dto.owner,
        treeCount: dto.tree_count,
        ownerId: dto.owner_id,
        address: dto.address,
        bounds: dto.boundary
    }
}

function toHarvestRecord(dto: HarvestRecordDto): HarvestRecord {
    return {
        id: dto.harvest_id,
        yield: dto.raw_yield,
        unit: dto.unit,
        harvestDate: dto.harvest_date,
        notes: dto.notes ?? "",
    }
}

function toCoffeeTree(dto: CoffeeTreeDto): CoffeeTree {
    return {
        age: dto.age,
        coordinates: dto.coordinates,
        datePlanted: dto.date_planted,
        id: dto.tree_id,
        leafAttributes: dto.leaf_attributes,
        name: dto.name,
        treeNumber: dto.tree_number,
        type: dto.type,
        leafImagePath: dto.leaf_photo_path,
        treeImagePath: dto.tree_photo_path,
        qrCode: dto.qr_code,
        displayId: dto.display_id,
        dateDocumented: dto.date_documented,
        address: dto.address,
        notes: dto.notes,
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

export async function getHarvestRecords(farmId: string | number): Promise<HarvestRecord[]> {

    const response = await apiFetch<{ harvests: HarvestRecordDto[] }>(
        `/admin/management/farms/${farmId}/harvests`,
        { method: "GET" }
    )

    return response.harvests.map(toHarvestRecord)
}

export async function getFarmTrees(farmId: string | number): Promise<CoffeeTree[]> {
    const response = await apiFetch<{ trees: CoffeeTreeDto[] }>(
        `/admin/management/farms/${farmId}/trees`,
        { method: "GET" }
    )
    return response.trees.map(toCoffeeTree)
}