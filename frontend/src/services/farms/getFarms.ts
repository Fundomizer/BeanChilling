import { getJson, sendJson } from '../apiClient';
import { USE_MOCK_DATA } from '../../utils/loadEnv';
import { emptyFarm, Farm, FarmDto, FarmWriteDto } from '../../types/FarmTypes';
import farmsFixture from './__fixtures__/farms.json';

/**
 * Fetches the farms the signed-in user owns.
 */
export async function getFarms(signal?: AbortSignal): Promise<Farm[]> {
    // While the endpoint is being built, serve the sample response instead.
    const dto = USE_MOCK_DATA
        ? (farmsFixture as FarmDto[])
        : await getJson<FarmDto[]>('/api/farms', signal)

    return (dto ?? []).map(toFarm)
}

/**
 * Fetches one farm for the edit form. A blank id means the user is adding one,
 * so the caller gets an empty farm rather than a request.
 */
export async function getFarm(id: string, signal?: AbortSignal): Promise<Farm> {
    if (!id) return emptyFarm()

    if (USE_MOCK_DATA) {
        const match = (farmsFixture as FarmDto[]).find((dto) => String(dto.farm_id) === id)
        return match ? toFarm(match) : emptyFarm()
    }

    return toFarm(await getJson<FarmDto>(`/api/farms/${id}`, signal))
}

/**
 * Creates or updates a farm. No-ops while USE_MOCK_API is set.
 */
export async function saveFarm(farm: Farm): Promise<void> {
    if (USE_MOCK_DATA) return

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
 * Removes a farm. No-ops while USE_MOCK_API is set.
 */
export async function deleteFarm(farm: Farm): Promise<void> {

    // TODO add business logic here later on
    if (USE_MOCK_DATA || !farm.id) return
    await sendJson(`/api/farms/${farm.id}`, 'DELETE')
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
        coordinates: [0, 0]
    }
}

function numberOrBlank(value?: number): string {
    return typeof value === 'number' ? value.toLocaleString() : ''
}
