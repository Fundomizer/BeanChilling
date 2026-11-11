import { HarvestRecordDto, HarvestRecordWriteDto } from '../../types/HarvestTypes';
import { CoffeeTreeJSON } from '../../types/GISTypes';
import { toIsoDate } from '../../utils/isoDate';
import { ageFrom } from '../../utils/treeAge';
import { localIdOf, OutboxEntry } from './outbox';
import { harvestsBeingDeleted } from '../harvest/deleteHarvest';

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
    if (entries.length === 0 && harvestsBeingDeleted().size === 0) return body

    if (path === '/api/harvests' && Array.isArray(body)) {
        return harvestList(body as HarvestRecordDto[], entries)
    }

    const harvest = /^\/api\/harvests\/([^/]+)$/.exec(path)
    if (harvest && harvest[1] !== 'options' && body && typeof body === 'object') {
        return harvestList([body as HarvestRecordDto], entries, false)[0] ?? body
    }

    const trees = /^\/api\/farms\/([^/]+)\/coffee-trees$/.exec(path)
    if (trees && Array.isArray(body)) {
        return treeList(trees[1], body as CoffeeTreeJSON[], entries)
    }

    return body
}

function harvestList(list: HarvestRecordDto[], entries: OutboxEntry[], hideDeleted = true): HarvestRecordDto[] {
    // Deleted, waiting to upload or still undoable: gone from the lists already
    const deleted = new Set(hideDeleted ? [
        ...harvestsBeingDeleted(),
        ...entries.flatMap((entry) => (entry.kind === 'harvest.delete' ? [entry.harvestId] : [])),
    ] : [])

    const updated = list.filter((record) => !deleted.has(String(record.harvest_id))).map((record) => {
        const update = entries.find(
            (entry) => entry.kind === 'harvest.update' && entry.harvestId === String(record.harvest_id),
        )
        if (!update || update.kind !== 'harvest.update') return record
        return { ...record, ...fromHarvestBody(update.body), farm_name: update.farmName, sync_state: update.status }
    })

    const created: HarvestRecordDto[] = entries.flatMap((entry) =>
        entry.kind === 'harvest.create' && !deleted.has(localIdOf(entry))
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
                heightCm: update.body.height_cm,
                canopyCm: update.body.canopy_cm,
                vigor: update.body.vigor,
                firstFloweringMonths: update.body.first_flowering_months,
                firstFruitingMonths: update.body.first_fruiting_months,
                yieldPerTreeKg: update.body.yield_per_tree_kg,
                notes: update.body.notes,
                leafAttributes: update.body.leaf_attributes ?? [],
                datePlanted: update.body.date_planted,
                ...(update.body.date_documented && { dateDocumented: update.body.date_documented }),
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
                dateDocumented: entry.body.date_documented ?? toIsoDate(new Date(entry.createdAt)),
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

