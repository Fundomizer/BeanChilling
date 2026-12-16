import { getJson, sendJson } from '../apiClient';
import { getOutbox, isLocalId } from '../offline/outbox';
import { applyPending } from '../offline/pendingOverlay';
import { sendOrQueue, WriteOutcome } from '../offline/sendOrQueue';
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
import { parseKg } from '../../utils/parseKg';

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

    // Made offline and not uploaded yet: it only exists in the outbox
    if (isLocalId(id)) {
        const pending = applyPending('/api/harvests', [], await getOutbox()) as HarvestRecordDto[]
        const record = pending.find((dto) => String(dto.harvest_id) === id)
        if (!record) throw new Error('This record is no longer waiting to upload')
        return toRecord(record)
    }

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
 * Creates or updates a record. Offline, it's kept on the phone and uploaded
 * once the server can be reached (offline/sendOrQueue.ts).
 */
export async function saveHarvest(record: HarvestRecord): Promise<WriteOutcome> {
    const body: HarvestRecordWriteDto = {
        farm_id: Number(record.farmId),
        harvest_date: record.harvestDate,
        ...(record.harvestTime ? { harvest_time: record.harvestTime } : {}),
        // Kept as text in the UI so a half-typed amount survives editing
        // "12,5" is how many phones type a decimal; the form says it works
        quantity: parseKg(record.quantity) ?? 0,
        // Per variety when the form asked for it (the server sums them)
        ...(record.arabicaKg !== undefined && record.arabicaKg !== '' || record.robustaKg !== undefined && record.robustaKg !== ''
            ? { arabica_kg: parseKg(record.arabicaKg) ?? 0, robusta_kg: parseKg(record.robustaKg) ?? 0 }
            : {}),
        unit: record.unit || 'kg',
        // The server rejects an empty grade or method, so blanks are left out
        ...(record.qualityGrade ? { quality_grade: record.qualityGrade } : {}),
        ...(record.harvestMethod ? { harvest_method: record.harvestMethod } : {}),
        notes: record.notes,
    }

    if (record.id) {
        return sendOrQueue(
            () => sendJson(`/api/harvests/${record.id}`, 'PATCH', body),
            { kind: 'harvest.update', harvestId: record.id, body, farmName: record.farmName },
        )
    }
    return sendOrQueue(
        () => sendJson('/api/harvests', 'POST', body),
        { kind: 'harvest.create', body, farmName: record.farmName },
    )
}

function toRecord(dto: HarvestRecordDto): HarvestRecord {
    return {
        id: String(dto.harvest_id),
        farmId: String(dto.farm_id),
        farmName: dto.farm_name ?? '',
        harvestDate: dto.harvest_date,
        harvestTime: dto.harvest_time ?? '',
        quantity: String(dto.quantity),
        arabicaKg: dto.arabica_kg === null || dto.arabica_kg === undefined ? '' : String(dto.arabica_kg),
        robustaKg: dto.robusta_kg === null || dto.robusta_kg === undefined ? '' : String(dto.robusta_kg),
        unit: dto.unit,
        qualityGrade: dto.quality_grade ?? '',
        harvestMethod: dto.harvest_method ?? '',
        notes: dto.notes ?? '',
        syncState: dto.sync_state,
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
        benchmark: {
            averageFarmKg: dto.benchmark?.average_farm_kg ?? null,
            nearbyFarmsKg: dto.benchmark?.nearby_farms_kg ?? null,
            nearbyFarmsCount: dto.benchmark?.nearby_farms_count ?? 0,
        },
    }
}
