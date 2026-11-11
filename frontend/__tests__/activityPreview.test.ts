import { activityPreviewLines } from '../src/utils/activityPreview';

/**
 * The dashboard's Recent Activity rows show a headline and, under it, what it
 * was about -- "New plant added" / "Robusta" -- rather than one long title.
 */
describe('activityPreviewLines', () => {
    test('splits "<what happened> - <subject>" into headline and subject', () => {
        expect(
            activityPreviewLines({ title: 'New plant added - Robusta', description: 'A new robusta tree was documented on QA Repro Farm.' }),
        // Older "plant" titles read as "tree" (QA 2026-11-09, U11)
        ).toEqual({ headline: 'New tree added', detail: 'Robusta' });
    });

    test('splits at the first separator only, so a subject may contain one', () => {
        expect(
            activityPreviewLines({ title: 'Support request submitted - Map - will not load', description: 'x' }),
        ).toEqual({ headline: 'Support request submitted', detail: 'Map - will not load' });
    });

    test('a title with no subject shows its description underneath', () => {
        expect(
            activityPreviewLines({ title: 'User Logged In', description: 'Successful login.' }),
        ).toEqual({ headline: 'User Logged In', detail: 'Successful login.' });
    });

    test('a hyphen inside a word is not a separator', () => {
        expect(
            activityPreviewLines({ title: 'Hand-picked harvest logged', description: '12 kg recorded.' }),
        ).toEqual({ headline: 'Hand-picked harvest logged', detail: '12 kg recorded.' });
    });

    test('an empty side of the separator falls back to the whole title and description', () => {
        expect(activityPreviewLines({ title: 'Farm added - ', description: 'It was registered.' }))
            .toEqual({ headline: 'Farm added - ', detail: 'It was registered.' });
        expect(activityPreviewLines({ title: ' - Robusta', description: 'It was registered.' }))
            .toEqual({ headline: ' - Robusta', detail: 'It was registered.' });
    });
});
