import { aiGuessLine, canQuickConfirm, groupTreesToConfirm, nextTreeCode } from '../src/utils/treesToConfirm';
import { CoffeeTree } from '../src/types/GISTypes';
import { Farm } from '../src/types/FarmTypes';

const tree = (id: number, farmId: string, aiArabicaPct: number | null, coffeeType: CoffeeTree['coffeeType'] = 'arabica') =>
    ({ id, farmId, aiArabicaPct, coffeeType, displayId: `X-${id}` }) as unknown as CoffeeTree
const farm = (id: string, name: string) => ({ id, name, code: 'OF-01', nextArabicaNumber: 6, nextRobustaNumber: 13 }) as unknown as Farm

describe('trees to confirm', () => {
    it('says the AI guess in words', () => {
        expect(aiGuessLine(tree(1, '1', 70))).toBe('AI: 70% Arabica')
        expect(aiGuessLine(tree(1, '1', 30, 'robusta'))).toBe('AI: 70% Robusta')
        expect(aiGuessLine(tree(1, '1', 50))).toBe('AI: 50% Arabica, 50% Robusta')
    })

    it('offers one tap only from 70% sure', () => {
        expect(canQuickConfirm(tree(1, '1', 70))).toBe(true)
        expect(canQuickConfirm(tree(1, '1', 31, 'robusta'))).toBe(false)
        expect(canQuickConfirm(tree(1, '1', 50))).toBe(false)
        expect(canQuickConfirm(tree(1, '1', null))).toBe(false)
    })

    it('puts the least sure trees and their farm first', () => {
        const groups = groupTreesToConfirm(
            [farm('1', 'Oval'), farm('2', 'Canteen')],
            [tree(1, '1', 90), tree(2, '2', 10, 'robusta'), tree(3, '2', 55), tree(4, '1', 70)],
        )
        expect(groups.map((group) => group.farm.name)).toEqual(['Canteen', 'Oval'])
        expect(groups[0].trees.map((entry) => entry.id)).toEqual([3, 2])
        expect(groups[1].trees.map((entry) => entry.id)).toEqual([4, 1])
    })

    it('names the code a tree moves to', () => {
        expect(nextTreeCode(farm('1', 'Oval'), 'robusta')).toBe('OF-01-R013')
        expect(nextTreeCode(undefined, 'robusta')).toBeNull()
    })
})
