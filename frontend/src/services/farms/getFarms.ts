import { getJson, sendJson } from '../apiClient';
import { USE_MOCK_DATA } from '../../utils/loadEnv';
import { emptyFarm, Farm, FarmDto, FarmWriteDto } from '../../types/FarmTypes';
import farmsFixture from './__fixtures__/farms.json';

/**
 * The farms the app is holding while USE_MOCK_API is set.
 *
 * SCAFFOLDING - delete this and the mock branches below once POST /api/farms
 * exists. The fixture is bundled into the app and cannot be written to, so
 * adds and edits live here instead and are lost when the app restarts. That is
 * deliberate: it lets the Add Farm flow be demonstrated end to end without
 * pretending anything is persisted.
 */
let mockFarms: FarmDto[] | null = null

function mockStore(): FarmDto[] {
    if (!mockFarms) mockFarms = (farmsFixture as FarmDto[]).map((dto) => ({ ...dto }))
    return mockFarms
}

/**
 * Fetches the farms the signed-in user owns.
 *
 * Unlike most other services in this app, this one no longer checks
 * USE_MOCK_DATA -- POST/GET /api/farms are real and tested now, so this
 * always calls them. (Dashboard/harvest/etc. still fall back to fixtures
 * until their endpoints exist.)
 */
export async function getFarms(signal?: AbortSignal): Promise<Farm[]> {
    const dto = USE_MOCK_DATA
        ? mockStore()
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
    if (USE_MOCK_DATA) {
        const store = mockStore()
        const existing = store.findIndex((dto) => String(dto.farm_id) === farm.id)

        if (existing >= 0) {
            store[existing] = { ...store[existing], ...editableFields(farm) }
            return
        }

        const nextId = store.reduce((max, dto) => Math.max(max, dto.farm_id), 0) + 1
        store.push({
            farm_id: nextId,
            farm_owner_id: 1,
            altitude: 0,
            size: 0,
            processes: '',
            tree_count: 0,
            ...editableFields(farm),
        })
        return
    }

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
 * The fields the farm form actually collects, in wire shape.
 *
 * Deliberately excludes tree_count, size and the variety splits: the form does
 * not ask for them, so writing them back would blank them on every edit.
 */
function editableFields(farm: Farm): Partial<FarmDto> & { name: string } {
    return {
        name: farm.name,
        owner_name: farm.ownerName,
        address: farm.address,
        image_url: farm.imageUrl,
        permissions: farm.permissions,
        farming_practices: farm.farmingPractices,
        coordinates: farm.coordinates,
    }
}

/**
 * Removes a farm. Not implemented server-side (no DELETE /api/farms/<id>
 * route exists yet) -- kept as a no-op rather than issuing a request that
 * would just fail.
 */
export async function deleteFarm(farm: Farm): Promise<void> {
    if (!farm.id) return

    if (USE_MOCK_DATA) {
        const store = mockStore()
        const at = store.findIndex((dto) => String(dto.farm_id) === farm.id)
        if (at >= 0) store.splice(at, 1)
        return
    }

    await sendJson(`/api/farms/${farm.id}`, 'DELETE')
    // TODO implement DELETE /api/farms/<id> on the backend, then call it here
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
    }
}

function numberOrBlank(value?: number): string {
    return typeof value === 'number' ? value.toLocaleString() : ''
}
