import { useCallback, useState } from 'react';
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

    const scan = useCallback(async (photoUri: string) => {
        setSubmitting(true);
        setError(null);
        setResult(null);
        try {
            const classification = await classifyLeaf(photoUri);
            setResult(classification);
        } catch (cause) {
            setError(leafScanError(cause));
        } finally {
            setSubmitting(false);
        }
    }, []);

    const reset = useCallback(() => {
        setResult(null);
        setError(null);
    }, []);

    return { scan, reset, submitting, error, result };
}
