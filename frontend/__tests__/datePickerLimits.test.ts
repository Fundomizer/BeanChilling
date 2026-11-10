import fs from 'fs';
import path from 'path';
import { EARLIEST_PICKER_DATE } from '../src/utils/datePickerLimits';

/**
 * QA 2026-11-09 B3: given only maximumDate, the Android picker clamps to a
 * minimum of 0 ms, so dates before 1970 became 1 Jan 1970. Every picker with a
 * maximum must also set a minimum.
 */
function sources(dir: string): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? sources(full) : /\.tsx?$/.test(entry.name) ? [full] : [];
    });
}

test('the earliest pickable date is before 1970', () => {
    expect(EARLIEST_PICKER_DATE.getFullYear()).toBeLessThan(1970);
});

test('every DateTimePicker with a maximumDate also has a minimumDate', () => {
    const missing: string[] = [];
    for (const file of sources(path.join(__dirname, '../src'))) {
        const text = fs.readFileSync(file, 'utf8');
        for (const match of text.matchAll(/<DateTimePicker[\s\S]*?\/>/g)) {
            if (match[0].includes('maximumDate') && !match[0].includes('minimumDate')) missing.push(path.basename(file));
        }
    }
    expect(missing).toEqual([]);
});
