import { postForm } from '../apiClient';
import { LeafClassification } from '../../types/ScannerTypes';

/**
 * Uploads a photo to POST /api/leaf-classifications and returns the
 * prediction. Sent as multipart form data rather than JSON -- it is the one
 * endpoint that takes a file -- which is why it goes through postForm.
 */
export async function classifyLeaf(photoUri: string): Promise<LeafClassification> {
    const form = new FormData();
    form.append('leaf_image', {
        uri: photoUri,
        type: 'image/jpeg',
        name: 'leaf.jpg',
    } as unknown as Blob);

    return postForm<LeafClassification>('/api/leaf-classifications', form);
}
