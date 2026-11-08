export interface HarvestRecord {
    id: string | number,
    harvestDate: string,
    yield: number,
    unit: string,
    notes: string,
}

export interface HarvestRecordDto {
    harvest_id: string | number,
    harvest_date: string,
    raw_yield: number,
    unit: string,
    notes?: string,
}