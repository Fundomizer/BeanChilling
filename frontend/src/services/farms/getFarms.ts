import { getJson, sendJson } from '../apiClient';
import { emptyFarm, Farm, FarmDto, FarmWriteDto } from '../../types/FarmTypes';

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
 * Fetches one farm for the edit form. A blank id means the user is adding one,
 * so the caller gets an empty farm rather than a request.
 */
export async function getFarm(id: string, signal?: AbortSignal): Promise<Farm> {
    if (!id) return emptyFarm()

    return toFarm(await getJson<FarmDto>(`/api/farms/${id}`, signal))
}

/**
 * Creates or updates a farm.
 */
export async function saveFarm(farm: Farm): Promise<void> {
    const body: FarmWriteDto = {
        name: farm.name,
        owner_name: farm.ownerName,
        address: farm.address,
        permissions: farm.permissions,
        farming_practices: farm.farmingPractices,
        coordinates: farm.coordinates,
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
        permissions: dto.permissions ?? [],
        farmingPractices: dto.farming_practices ?? '',
        treeCount: numberOrBlank(dto.tree_count),
        area: dto.size ? `${dto.size} ha` : '',
        arabicaCount: numberOrBlank(dto.arabica_count),
        robustaCount: numberOrBlank(dto.robusta_count),
        access: dto.access ?? 'owner',
    }
}

function numberOrBlank(value?: number): string {
    return typeof value === 'number' ? value.toLocaleString() : ''
}
