import { Farm } from '../types/FarmTypes';

export type FarmFilters = {
    /** Typed search: the farm's name, code, address or a variety it grows. */
    query: string
    variety: 'arabica' | 'robusta' | null
    forSale: boolean
}

export const NO_FARM_FILTERS: FarmFilters = { query: '', variety: null, forSale: false }

function count(value: string): number {
    return Number(value.replace(/,/g, '')) || 0
}

/**
 * The Coffee farms search and chips, applied on the phone so they answer as
 * fast as the user types, and work offline on the saved list. The harvest
 * month filter needs the estimate, so the server does that one.
 */
export function filterFarms(farms: Farm[], filters: FarmFilters): Farm[] {
    const words = filters.query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    return farms.filter((farm) => {
        if (filters.variety === 'arabica' && count(farm.arabicaCount) === 0) return false
        if (filters.variety === 'robusta' && count(farm.robustaCount) === 0) return false
        if (filters.forSale && !farm.forSale) return false
        if (words.length === 0) return true
        const haystack = [farm.name, farm.code ?? '', farm.address, ...farm.varieties].join(' ').toLowerCase()
        return words.every((word) => haystack.includes(word))
    })
}

export function hasFilters(filters: FarmFilters, month: number | null): boolean {
    return Boolean(filters.query.trim() || filters.variety || filters.forSale || month)
}
