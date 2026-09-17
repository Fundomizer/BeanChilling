import { getJson, sendJson } from '../apiClient';
import { emptyFarm, Farm, FarmDto, FarmWriteDto } from '../../types/FarmTypes';

/**
 * Fetches the farms the signed-in user owns.
 *
 * Unlike most other services in this app, this one no longer checks
 * USE_MOCK_DATA -- POST/GET /api/farms are real and tested now, so this
 * always calls them. (Dashboard/harvest/etc. still fall back to fixtures
 * until their endpoints exist.)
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
 *
 * Only creation (POST /api/farms) is implemented server-side so far --
 * editing an existing farm (PATCH /api/farms/<id>) will fail until that
 * route exists, since the thesis's own use case is "register a farm," not
 * edit one. Left calling PATCH rather than silently no-opping so that gap
 * is visible (a real error) instead of hidden.
 */
export async function saveFarm(farm: Farm): Promise<void> {
    const body: FarmWriteDto = {
        name: farm.name,
        owner_name: farm.ownerName,
        address: farm.address,
        permissions: farm.permissions,
        farming_practices: farm.farmingPractices,
    }

    if (farm.id) {
        await sendJson(`/api/farms/${farm.id}`, 'PATCH', body)
    } else {
        await sendJson('/api/farms', 'POST', body)
    }
}

/**
 * Removes a farm. Not implemented server-side (no DELETE /api/farms/<id>
 * route exists yet) -- kept as a no-op rather than issuing a request that
 * would just fail.
 */
export async function deleteFarm(farm: Farm): Promise<void> {
    // TODO implement DELETE /api/farms/<id> on the backend, then call it here
}

function toFarm(dto: FarmDto): Farm {
    return {
        id: String(dto.farm_id),
        name: dto.name,
        // The entity has no owner name or address yet, so the row hides them
        // rather than showing a placeholder.
        ownerName: dto.owner_name ?? '',
        address: dto.address ?? '',
        imageUrl: dto.image_url,
        permissions: dto.permissions ?? [],
        farmingPractices: dto.farming_practices ?? '',
        // Blank rather than "0" when the backend has not sent a figure, so the
        // card shows a dash instead of claiming the farm is empty.
        treeCount: numberOrBlank(dto.tree_count),
        area: dto.size ? `${dto.size} ha` : '',
        arabicaCount: numberOrBlank(dto.arabica_count),
        robustaCount: numberOrBlank(dto.robusta_count),
    }
}

function numberOrBlank(value?: number): string {
    return typeof value === 'number' ? value.toLocaleString() : ''
}
