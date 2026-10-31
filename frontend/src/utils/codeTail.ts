/**
 * The " · SCP-01" after a farm's name, built so a long name wraps *before*
 * the dot: the dot and the code stay together on one line, and the code never
 * splits at its hyphen. A plain " · SCP-01" let Android leave the dot alone at
 * the end of a line and the code on the next.
 */
export function codeTail(code: string): string {
    // Ordinary space before the dot (the only place to break), no-break space
    // after it, and a no-break hyphen inside the code
    return ` · ${code.replace(/-/g, '‑')}`
}
