import { getJson, sendJson } from '../apiClient';
import { BuyingInfo, emptyBuyingInfo, emptyFarm, Farm, FarmDto, FarmView, FarmViewDto, FarmWriteDto } from '../../types/FarmTypes';

/**
 * Fetches the farms the signed-in user owns, plus any an owner has shared with them
 * (a roaster's whole list).
 *
 * Always calls the real API -- there is deliberately no USE_MOCK_DATA branch
 * here. Farms are the parent of trees and harvests, which are always real, so
 * a mocked farm list would hand them ids the backend has never seen.
 */
export async function getFarms(signal?: AbortSignal): Promise<Farm[]> {
    const dto = await getJson<FarmDto[]>('/api/farms', signal)
    return (dto ?? []).map(toFarm)
}

/**
 * Every farm, for browsing without an account. With a month (1-12), only the
 * farms whose estimated next harvest falls in it -- worked out on the server,
 * which has the estimate.
 */
export async function getPublicFarms(harvestMonth: number | null, signal?: AbortSignal): Promise<Farm[]> {
    const path = harvestMonth ? `/api/farms?harvest_month=${harvestMonth}` : '/api/farms'
    const dto = await getJson<FarmDto[]>(path, signal)
    return (dto ?? []).map(toFarm)
}

/**
 * Fetches one farm for the edit form. A blank id means the user is adding one,
 * so the caller gets an empty farm rather than a request.
 */
export async function getFarm(id: string, signal?: AbortSignal): Promise<Farm> {
    if (!id) return emptyFarm()

    return toFarm(await getJson<FarmDto>(`/api/farms/${id}`, signal))
}

export async function getGuestFarm(id: string, signal?: AbortSignal): Promise<FarmView> {
    if (!id) return {
        id: "",
        name: "",
        code: "",
        coordinates: [0, 0],
        address: "",
        treeCount: "",
        arabicaCount: "",
        robustaCount: "",
        ownerName: "",
        email: "",
        contactNo: "",
        showContact: true,
        ...emptyBuyingInfo(),
    };
    return toFarmView(await getJson<FarmViewDto>(`/api/farms/info/${id}`, signal))
}

/**
 * Creates or updates a farm.
 */
export async function saveFarm(farm: Farm): Promise<void> {
    const body: FarmWriteDto = {
        name: farm.name,
        owner_name: farm.ownerName,
        address: farm.address,
        farming_practices: farm.farmingPractices,
        coordinates: farm.coordinates,
        altitude: altitudeNumber(farm.altitude),
        varieties: farm.varieties,
        processing_methods: farm.processingMethods,
        for_sale: farm.forSale,
    }

    if (farm.id) {
        await sendJson(`/api/farms/${farm.id}`, 'PATCH', body)
    } else {
        await sendJson('/api/farms', 'POST', body)
    }
}

/**
 * Removes a farm.
 */
export async function deleteFarm(farm: Farm): Promise<void> {
    if (!farm.id) return

    await sendJson(`/api/farms/${farm.id}`, 'DELETE')
}

function toFarm(dto: FarmDto): Farm {
    return {
        id: String(dto.farm_id),
        name: dto.name,
        ownerName: dto.owner_name ?? '',
        address: dto.address ?? '',
        imageUrl: dto.image_url,
        coordinates: dto.coordinates,
        farmingPractices: dto.farming_practices ?? '',
        code: dto.code,
        treeCount: numberOrBlank(dto.tree_count),
        area: dto.size ? `${dto.size} ha` : '',
        arabicaCount: numberOrBlank(dto.arabica_count),
        robustaCount: numberOrBlank(dto.robusta_count),
        access: dto.access ?? 'owner',
        ...toBuyingInfo(dto),
    }
}

function toFarmView(dto: FarmViewDto): FarmView {
    return {
        id: dto.id,
        name: dto.name,
        code: dto.code ?? "",
        coordinates: dto.coordinates,
        address: dto.address,
        treeCount: dto.tree_count,
        arabicaCount: dto.arabica_count,
        robustaCount: dto.robusta_count,
        ownerName: dto.owner_name,
        email: dto.email ?? "",
        contactNo: dto.phone_number ?? "",
        showContact: dto.show_contact ?? true,
        ...toBuyingInfo(dto),
    }
}

function toBuyingInfo(dto: Pick<FarmDto, 'varieties' | 'processing_methods' | 'for_sale'> & { altitude?: number | null }): BuyingInfo {
    return {
        altitude: typeof dto.altitude === 'number' ? String(dto.altitude) : '',
        varieties: dto.varieties ?? [],
        processingMethods: dto.processing_methods ?? [],
        forSale: Boolean(dto.for_sale),
    }
}

/** The typed altitude as whole metres; blank or unreadable means unknown. */
export function altitudeNumber(typed: string): number | null {
    const metres = Math.round(Number(typed.replace(/[^\d.]/g, '')))
    return typed.trim() && Number.isFinite(metres) && metres > 0 ? metres : null
}

function numberOrBlank(value?: number): string {
    return typeof value === 'number' ? value.toLocaleString() : ''
}
