import { altitudeNumber } from '../src/services/farms/getFarms';
import { greenRange } from '../src/services/harvest/getHarvestSummary';
import { checkInquiry } from '../src/services/inquiries/inquiries';
import { parseTrait } from '../src/components/farm/TreeTraitsFields';
import { farmEvents } from '../src/utils/activityPreview';
import { buyingFacts } from '../src/utils/buyingInfo';
import { treeLabel, treeTraitFacts } from '../src/utils/treeDisplayId';

jest.mock('../src/utils/loadEnv', () => ({ API_BASE: 'http://api.test' }));

describe('tree name is optional', () => {
    test('a tree is called by its name, else its ID, else its variety', () => {
        expect(treeLabel({ name: 'Mother tree', displayId: 'SCP-01-T001', coffeeType: 'arabica' })).toBe('Mother tree');
        expect(treeLabel({ name: '  ', displayId: 'SCP-01-T001', coffeeType: 'arabica' })).toBe('SCP-01-T001');
        expect(treeLabel({ name: '', displayId: null, coffeeType: 'robusta' })).toBe('Robusta tree');
    });
});

describe('more tree details', () => {
    test('typed values become numbers; blank or nonsense is "not recorded"', () => {
        expect(parseTrait('180')).toBe(180);
        expect(parseTrait('180.6')).toBe(181);
        expect(parseTrait('2,5', true)).toBe(2.5);
        expect(parseTrait('')).toBeNull();
        expect(parseTrait('abc')).toBeNull();
        expect(parseTrait('-3')).toBeNull();
    });

    test('only recorded details are listed, with units', () => {
        expect(treeTraitFacts({ heightCm: 180, vigor: 'high', yieldPerTreeKg: 2.5, canopyCm: null, notes: '' })).toEqual([
            { label: 'Height', value: '180 cm' },
            { label: 'Vigor', value: 'High' },
            { label: 'Yield per tree', value: '2.5 kg' },
        ]);
    });
});

describe('farm buying info', () => {
    test('altitude is whole metres, or unknown', () => {
        expect(altitudeNumber('1400')).toBe(1400);
        expect(altitudeNumber('1,400 m')).toBe(1400);
        expect(altitudeNumber('')).toBeNull();
        expect(altitudeNumber('0')).toBeNull();
    });

    test('roasters see the facts that are known, in order, and always whether coffee is for sale', () => {
        expect(buyingFacts({ altitude: '1400', varieties: ['Typica', 'Catimor'], processingMethods: ['washed', 'honey'], forSale: true }))
            .toEqual([
                { label: 'Altitude', value: '1,400 m' },
                { label: 'Varieties', value: 'Typica, Catimor' },
                { label: 'Processing', value: 'Washed, Honey' },
                { label: 'Coffee for sale', value: 'Yes' },
            ]);
        expect(buyingFacts({ altitude: '', varieties: [], processingMethods: [], forSale: false }))
            .toEqual([{ label: 'Coffee for sale', value: 'Not at the moment' }]);
    });
});

describe('green coffee estimate', () => {
    test('shows the green range when the server sends one', () => {
        const estimate = {
            status: 'estimated' as const, unit: 'kg' as const, low_kg: 420, high_kg: 500,
            expected_start: '2027-04-20', expected_end: '2027-05-18', last_season_kg: 500,
            green_low_kg: 70, green_high_kg: 100, cherry_to_green_ratio: 5.5,
        };
        expect(greenRange(estimate)).toBe('≈ 70 – 100 kg green coffee');
        expect(greenRange({ ...estimate, green_low_kg: undefined })).toBeNull();
        expect(greenRange({ status: 'not_enough_data', closed_seasons: 1, seasons_needed: 2 })).toBeNull();
    });
});

describe('home activity', () => {
    test('shows farm events, not sign-ins', () => {
        const logs = [
            { id: '1', category: 'login' },
            { id: '2', category: 'tree' },
            { id: '3', category: 'record' },
            { id: '4', category: 'failed_login' },
            { id: '5', category: 'inquiry' },
            { id: '6' },
        ];
        expect(farmEvents(logs).map((log) => log.id)).toEqual(['2', '3', '5']);
    });
});

describe('roaster inquiry', () => {
    test('says what is missing before sending', () => {
        expect(checkInquiry({ name: '', contact: 'a', message: ' ' })).toEqual({
            name: 'Enter your name or your roastery.',
            contact: 'Enter an email or phone number the owner can reply to.',
            message: 'Write a short message.',
        });
        expect(checkInquiry({ name: 'Aisley', contact: 'a@b.co', message: 'Hi' })).toEqual({});
    });
});
