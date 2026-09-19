import { API_BASE } from '../../utils/loadEnv';
import { ApiError } from '../apiClient';
import { LeafClassification } from '../../types/ScannerTypes';

/**
 * Uploads a photo to POST /api/leaf-classifications and returns the
 * prediction. A plain fetch with FormData rather than postJson/sendJson --
 * this is the one endpoint that sends a file instead of JSON, so it needs
 * its own multipart body and can't share their Content-Type: application/json
 * header.
 */
export async function classifyLeaf(photoUri: string): Promise<LeafClassification> {
    const form = new FormData();
    form.append('leaf_image', {
        uri: photoUri,
        type: 'image/jpeg',
        name: 'leaf.jpg',
    } as unknown as Blob);

    const response = await fetch(`${API_BASE}/api/leaf-classifications`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: form,
    });

    const body = await response.json().catch(() => undefined);

    if (!response.ok) {
        throw new ApiError(`Request to /api/leaf-classifications failed`, response.status, body);
    }

    return body as LeafClassification;
}
