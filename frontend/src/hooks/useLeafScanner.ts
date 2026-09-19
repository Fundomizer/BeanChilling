import { useCallback, useState } from 'react';
import { classifyLeaf } from '../services/scanner/classifyLeaf';
import { LeafClassification } from '../types/ScannerTypes';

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
        } catch {
            setError('Could not classify this photo. Check your connection and try again.');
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
