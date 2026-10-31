import { processingLabel } from '../constants/processingMethods';
import { FarmProfile } from '../types/FarmTypes';

/**
 * The farm's profile as fact rows ("Altitude", "1,400 m"). Unknown values are
 * left out rather than shown as blanks.
 */
export function farmProfileFacts(info: FarmProfile): { label: string; value: string }[] {
    const facts: { label: string; value: string }[] = []
    if (info.altitude) facts.push({ label: 'Altitude', value: `${Number(info.altitude).toLocaleString()} m` })
    if (info.varieties.length) facts.push({ label: 'Varieties', value: info.varieties.join(', ') })
    if (info.processingMethods.length) {
        facts.push({ label: 'Processing', value: info.processingMethods.map(processingLabel).join(', ') })
    }
    return facts
}
