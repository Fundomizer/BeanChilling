import { useCallback, useRef, useState } from 'react';
import { classifyLeaf } from '../services/scanner/classifyLeaf';
import { LeafClassification } from '../types/ScannerTypes';
import { ApiError } from '../services/apiClient';

/**
 * What to say when a leaf can't be checked. A 503 means the server has no leaf
 * model: the connection is fine, so it says the check isn't available (QA
 * C-list).
 */
export function leafScanError(cause: unknown): string {
    if (cause instanceof ApiError && cause.status === 503) return "Leaf check isn't available right now.";
    return "Couldn't classify this photo. Check your connection and try again.";
}

/**
 * Wraps classifyLeaf() with the loading/error/result state the screen needs,
 * matching the useAuth() pattern -- the screen calls scan() and reads
 * `submitting`/`error`/`result`, it never touches the service directly.
 */
export function useLeafScanner() {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<LeafClassification | null>(null);
    // Bumped by reset(), so a check the owner cancelled can't land afterwards
    const run = useRef(0);

    const scan = useCallback(async (photoUri: string) => {
        const id = ++run.current;
        setSubmitting(true);
        setError(null);
        setResult(null);
        try {
            const classification = await classifyLeaf(photoUri);
            if (id === run.current) setResult(classification);
        } catch (cause) {
            if (id === run.current) setError(leafScanError(cause));
        } finally {
            if (id === run.current) setSubmitting(false);
        }
    }, []);

    /** Clears the last check, and drops one still on its way (Cancel). */
    const reset = useCallback(() => {
        run.current += 1;
        setSubmitting(false);
        setResult(null);
        setError(null);
    }, []);

    return { scan, reset, submitting, error, result };
}
