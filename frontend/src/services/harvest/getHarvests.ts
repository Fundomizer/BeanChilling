import { getJson, sendJson } from '../apiClient';
import { USE_MOCK_DATA } from '../../utils/loadEnv';
import {
    emptyHarvestRecord,
    HarvestOptions,
    HarvestOptionsDto,
    HarvestRecord,
    HarvestRecordDto,
    HarvestRecordWriteDto,
} from '../../types/HarvestTypes';
import harvestsFixture from './__fixtures__/harvests.json';
import optionsFixture from './__fixtures__/harvestOptions.json';

/**
 * Fetches the signed-in user's harvesting records, newest first.
 */
export async function getHarvests(signal?: AbortSignal): Promise<HarvestRecord[]> {
    // While the endpoint is being built, serve the sample response instead.
    const dto = USE_MOCK_DATA
        ? (harvestsFixture as HarvestRecordDto[])
        : await getJson<HarvestRecordDto[]>('/api/harvests', signal)

    return (dto ?? []).map(toRecord)
}

/**
 * Fetches one record for the edit form. A blank id means the user is adding
 * one, so the caller gets an empty record rather than a request.
 */
export async function getHarvest(id: string, signal?: AbortSignal): Promise<HarvestRecord> {
    if (!id) return emptyHarvestRecord()

    if (USE_MOCK_DATA) {
        const match = (harvestsFixture as HarvestRecordDto[]).find(
            (dto) => String(dto.harvest_id) === id,
        )
        return match ? toRecord(match) : emptyHarvestRecord()
    }

    return toRecord(await getJson<HarvestRecordDto>(`/api/harvests/${id}`, signal))
}

/**
 * The dropdown vocabularies used by the record form.
 */
export async function getHarvestOptions(signal?: AbortSignal): Promise<HarvestOptions> {
    const dto = USE_MOCK_DATA
        ? (optionsFixture as HarvestOptionsDto)
        : await getJson<HarvestOptionsDto>('/api/harvests/options', signal)

    return {
        units: dto.units ?? [],
        qualityGrades: dto.quality_grades ?? [],
        harvestMethods: dto.harvest_methods ?? [],
    }
}

/**
 * Creates or updates a record. No-ops while USE_MOCK_API is set.
 */
export async function saveHarvest(record: HarvestRecord): Promise<void> {
    if (USE_MOCK_DATA) return

    const body: HarvestRecordWriteDto = {
        farm_id: Number(record.farmId),
        harvest_date: record.harvestDate,
        // Kept as text in the UI so a half-typed amount survives editing
        quantity: Number(record.quantity) || 0,
        unit: record.unit,
        quality_grade: record.qualityGrade,
        harvest_method: record.harvestMethod,
        notes: record.notes,
    }

    if (record.id) {
        await sendJson(`/api/harvests/${record.id}`, 'PATCH', body)
    } else {
        await sendJson('/api/harvests', 'POST', body)
    }
}

function toRecord(dto: HarvestRecordDto): HarvestRecord {
    return {
        id: String(dto.harvest_id),
        farmId: String(dto.farm_id),
        farmName: dto.farm_name ?? '',
        harvestDate: dto.harvest_date,
        quantity: String(dto.quantity),
        unit: dto.unit,
        qualityGrade: dto.quality_grade,
        harvestMethod: dto.harvest_method,
        notes: dto.notes ?? '',
    }
}
