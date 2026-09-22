import { getJson, sendJson } from '../apiClient';
import { USE_MOCK_DATA } from '../../utils/loadEnv';
import {
    emptyHarvestRecord,
    FarmOverview,
    FarmOverviewDto,
    HarvestOptions,
    HarvestOptionsDto,
    HarvestRecord,
    HarvestRecordDto,
    HarvestRecordWriteDto,
} from '../../types/HarvestTypes';
import overviewFixture from './__fixtures__/farmOverview.json';

/**
 * Fetches the signed-in user's harvesting records, newest first.
 *
 * Real now (POST/GET/PATCH /api/harvests) -- no USE_MOCK_DATA branch, same as
 * getFarms.ts. Only getFarmOverview below still reads its fixture, since the
 * aggregation endpoint it needs isn't built yet.
 */
export async function getHarvests(signal?: AbortSignal): Promise<HarvestRecord[]> {
    const dto = await getJson<HarvestRecordDto[]>('/api/harvests', signal)
    return (dto ?? []).map(toRecord)
}

/**
 * Fetches one record for the edit form. A blank id means the user is adding
 * one, so the caller gets an empty record rather than a request.
 */
export async function getHarvest(id: string, signal?: AbortSignal): Promise<HarvestRecord> {
    if (!id) return emptyHarvestRecord()

    return toRecord(await getJson<HarvestRecordDto>(`/api/harvests/${id}`, signal))
}

/**
 * The single most recent harvest for one farm, from the signed-in user's own
 * harvest list (already sorted newest-first) -- backs the roaster's map
 * footer (thesis Figure 33: "the farm's most recent harvest information").
 * Not worth a dedicated endpoint for one record.
 */
export async function getLatestHarvestForFarm(
    farmId: string,
    signal?: AbortSignal,
): Promise<HarvestRecord | null> {
    const harvests = await getHarvests(signal)
    return harvests.find((harvest) => harvest.farmId === farmId) ?? null
}

/**
 * The dropdown vocabularies used by the record form.
 */
export async function getHarvestOptions(signal?: AbortSignal): Promise<HarvestOptions> {
    const dto = await getJson<HarvestOptionsDto>('/api/harvests/options', signal)

    return {
        units: dto.units ?? [],
        qualityGrades: dto.quality_grades ?? [],
        harvestMethods: dto.harvest_methods ?? [],
    }
}

/**
 * Creates or updates a record.
 */
export async function saveHarvest(record: HarvestRecord): Promise<void> {
    const body: HarvestRecordWriteDto = {
        farm_id: Number(record.farmId),
        harvest_date: record.harvestDate,
        // Kept as text in the UI so a half-typed amount survives editing
        quantity: Number(record.quantity) || 0,
        unit: record.unit,
        quality_grade: record.qualityGrade,
        harvest_method: record.harvestMethod,
        selling_price: record.sellingPrice ? Number(record.sellingPrice) : undefined,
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
        sellingPrice: dto.selling_price != null ? String(dto.selling_price) : '',
        notes: dto.notes ?? '',
    }
}

/**
 * Totals per farm and the recent harvest periods, for the Harvest tab.
 */
export async function getFarmOverview(signal?: AbortSignal): Promise<FarmOverview> {
    // While the endpoint is being built, serve the sample response instead.
    const dto = USE_MOCK_DATA
        ? (overviewFixture as FarmOverviewDto)
        : await getJson<FarmOverviewDto>('/api/harvests/overview', signal)

    return {
        yields: (dto.yields ?? []).map((row) => ({
            farmId: String(row.farm_id),
            farmName: row.farm_name,
            total: `${row.total_kg.toLocaleString()} kg`,
            amount: row.total_kg,
        })),
        summary: (dto.summary ?? []).map((row) => ({
            id: String(row.summary_id),
            period: row.period_label,
            grade: row.quality_grade,
            method: row.harvest_method,
            total: `${row.quantity.toLocaleString()} ${row.unit}`.trim(),
        })),
    }
}
