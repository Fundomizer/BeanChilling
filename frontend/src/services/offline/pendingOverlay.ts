import { HarvestRecordDto, HarvestRecordWriteDto } from '../../types/HarvestTypes';
import { CoffeeTreeJSON } from '../../types/GISTypes';
import { toIsoDate } from '../../utils/isoDate';
import { localIdOf, OutboxEntry } from './outbox';

/**
 * Lays the changes still waiting in the outbox over a server answer, so a
 * record saved offline shows up on screen straight away -- marked with its
 * sync state -- instead of only after it uploads.
 *
 * Applied to whatever getJson returns, live or from the phone's saved copy;
 * the saved copy itself is never edited, so it always mirrors what the server
 * last said. Paths it doesn't know are returned untouched.
 */
export function applyPending(path: string, body: unknown, entries: OutboxEntry[]): unknown {
    if (entries.length === 0) return body

    if (path === '/api/harvests' && Array.isArray(body)) {
        return harvestList(body as HarvestRecordDto[], entries)
    }

    const harvest = /^\/api\/harvests\/([^/]+)$/.exec(path)
    if (harvest && harvest[1] !== 'options' && body && typeof body === 'object') {
        return harvestList([body as HarvestRecordDto], entries)[0] ?? body
    }

    const trees = /^\/api\/farms\/([^/]+)\/coffee-trees$/.exec(path)
    if (trees && Array.isArray(body)) {
        return treeList(trees[1], body as CoffeeTreeJSON[], entries)
    }

    return body
}

function harvestList(list: HarvestRecordDto[], entries: OutboxEntry[]): HarvestRecordDto[] {
    const updated = list.map((record) => {
        const update = entries.find(
            (entry) => entry.kind === 'harvest.update' && entry.harvestId === String(record.harvest_id),
        )
        if (!update || update.kind !== 'harvest.update') return record
        return { ...record, ...fromHarvestBody(update.body), farm_name: update.farmName, sync_state: update.status }
    })

    const created: HarvestRecordDto[] = entries.flatMap((entry) =>
        entry.kind === 'harvest.create'
            ? [{
                harvest_id: localIdOf(entry),
                ...fromHarvestBody(entry.body),
                farm_name: entry.farmName,
                sync_state: entry.status,
            }]
            : [],
    )

    // Newest first, like the server's own list
    return [...created.reverse(), ...updated]
}

function fromHarvestBody(body: HarvestRecordWriteDto) {
    return {
        farm_id: body.farm_id,
        harvest_date: body.harvest_date,
        quantity: body.quantity,
        unit: body.unit,
        quality_grade: body.quality_grade,
        harvest_method: body.harvest_method,
        selling_price: body.selling_price ?? null,
        notes: body.notes,
    }
}

function treeList(farmId: string, list: CoffeeTreeJSON[], entries: OutboxEntry[]): CoffeeTreeJSON[] {
    const forFarm = entries.filter((entry) => 'farmId' in entry && String(entry.farmId) === String(farmId))
    if (forFarm.length === 0) return list

    const deleted = new Set(
        forFarm.flatMap((entry) => (entry.kind === 'tree.delete' ? [String(entry.treeId)] : [])),
    )

    const kept = list
        .filter((tree) => !deleted.has(String(tree.id)))
        .map((tree) => {
            const update = forFarm.find((entry) => entry.kind === 'tree.update' && entry.treeId === String(tree.id))
            if (!update || update.kind !== 'tree.update') return tree
            return {
                ...tree,
                name: update.body.name,
                coffeeType: update.body.type,
                leafAttributes: update.body.leaf_attributes ?? [],
                datePlanted: update.body.date_planted,
                treeAge: ageFrom(update.body.date_planted),
                coordinates: [update.body.lng, update.body.lat],
                syncState: update.status,
                localTreePhoto: update.treePhoto,
                localLeafPhoto: update.leafPhoto,
            }
        })

    const created: CoffeeTreeJSON[] = forFarm.flatMap((entry) =>
        entry.kind === 'tree.create'
            ? [{
                id: localIdOf(entry),
                farmId: Number(entry.farmId),
                farm: entry.farmName,
                name: entry.body.name,
                coffeeType: entry.body.type,
                leafAttributes: entry.body.leaf_attributes ?? [],
                coordinates: [entry.body.lng, entry.body.lat],
                datePlanted: entry.body.date_planted,
                dateDocumented: toIsoDate(new Date(entry.createdAt)),
                treeAge: ageFrom(entry.body.date_planted),
                // The server assigns the QR code; there's none until it's uploaded
                qrCode: undefined,
                treePhotoUrl: null,
                leafPhotoUrl: null,
                localTreePhoto: entry.treePhoto,
                localLeafPhoto: entry.leafPhoto,
                syncState: entry.status,
            }]
            : [],
    )

    return [...kept, ...created]
}

/** Same wording as the backend's CoffeeTree age, e.g. "2 years, 6 months". */
export function ageFrom(isoDatePlanted: string, today = new Date()): string {
    const [year, month] = isoDatePlanted.split('-').map(Number)
    if (!year || !month) return 'unknown'
    const months = Math.max((today.getFullYear() - year) * 12 + (today.getMonth() + 1 - month), 0)
    const unit = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`
    if (months < 12) return unit(months, 'month')
    const years = Math.floor(months / 12)
    const rest = months % 12
    return rest ? `${unit(years, 'year')}, ${unit(rest, 'month')}` : unit(years, 'year')
}
