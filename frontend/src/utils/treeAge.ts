import { toIsoDate } from './isoDate'

/** Same wording as the backend's CoffeeTree age, e.g. "2 years, 6 months". */
export function ageFrom(isoDatePlanted: string | null, today = new Date()): string {
    const [year, month] = (isoDatePlanted ?? '').split('-').map(Number)
    if (!year || !month) return 'unknown'
    const months = Math.max((today.getFullYear() - year) * 12 + (today.getMonth() + 1 - month), 0)
    const unit = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`
    if (months < 12) return unit(months, 'month')
    const years = Math.floor(months / 12)
    const rest = months % 12
    return rest ? `${unit(years, 'year')}, ${unit(rest, 'month')}` : unit(years, 'year')
}

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * A tree's exact age today, from its date planted (a Date, or an ISO string as
 * the API sends it): "2 years, 6 months, 14 days", "1 month", "12 days".
 */
export function treeAge(datePlanted: Date | string, today = new Date()): string {
    const iso = datePlanted instanceof Date ? toIsoDate(datePlanted) : String(datePlanted).slice(0, 10)
    const [year, month, day] = iso.split('-').map(Number)
    if (!year || !month || !day) return 'unknown'

    // The day the tree turned `months` old; a planting on the 31st falls on the
    // last day of a shorter month rather than spilling into the next
    const monthiversary = (months: number) => {
        const lastDay = new Date(year, month - 1 + months + 1, 0).getDate()
        return Date.UTC(year, month - 1 + months, Math.min(day, lastDay))
    }
    const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())

    let months = (today.getFullYear() - year) * 12 + (today.getMonth() + 1 - month)
    if (monthiversary(months) > now) months -= 1
    if (months < 0) return '0 days'
    const days = Math.round((now - monthiversary(months)) / DAY_MS)

    const unit = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`
    const parts = [
        Math.floor(months / 12) && unit(Math.floor(months / 12), 'year'),
        months % 12 && unit(months % 12, 'month'),
        days && unit(days, 'day'),
    ].filter(Boolean)
    return parts.length ? parts.join(', ') : '0 days'
}
