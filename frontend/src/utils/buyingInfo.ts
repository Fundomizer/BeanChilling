import { processingLabel } from '../constants/processingMethods';
import { BuyingInfo } from '../types/FarmTypes';

/**
 * The farm's buying info as fact rows ("Altitude", "1,400 m"), in the order
 * roasters weigh them. Unknown values are left out rather than shown as blanks.
 */
export function buyingFacts(info: BuyingInfo): { label: string; value: string }[] {
    const facts: { label: string; value: string }[] = []
    if (info.altitude) facts.push({ label: 'Altitude', value: `${Number(info.altitude).toLocaleString()} m` })
    if (info.varieties.length) facts.push({ label: 'Varieties', value: info.varieties.join(', ') })
    if (info.processingMethods.length) {
        facts.push({ label: 'Processing', value: info.processingMethods.map(processingLabel).join(', ') })
    }
    facts.push({ label: 'Coffee for sale', value: info.forSale ? 'Yes' : 'Not at the moment' })
    return facts
}
