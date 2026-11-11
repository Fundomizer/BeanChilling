/**
 * The earliest day the date pickers offer. It must always be passed with
 * `maximumDate`: given only a maximum, the Android picker clamps every choice
 * to a minimum of 0 ms, so a tree planted in 1965 was saved as 1 Jan 1970
 * (QA 2026-11-09, B3).
 */
export const EARLIEST_PICKER_DATE = new Date(1900, 0, 1)
