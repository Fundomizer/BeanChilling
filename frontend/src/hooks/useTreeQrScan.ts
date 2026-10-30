import { useCallback, useEffect, useRef, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import { ApiError } from '../services/apiClient';
import { getCoffeeTreeById } from '../services/gis/getCoffeeMarkers';
import { chooseQrImage } from '../services/qr/decodeQrImage';
import { parseTreeCode } from '../services/qr/treeCode';
import { CoffeeTree } from '../types/GISTypes';
import { describeApiError } from '../utils/apiErrorMessage';

export type TreeScanStatus =
    | { kind: 'scanning' }
    | { kind: 'reading-image' }
    | { kind: 'looking-up' }
    | { kind: 'error'; message: string };

const NOT_A_TREE_CODE = 'That QR code is not a BeanChilling tree code.';

/**
 * Everything a tree QR scanner does apart from drawing itself: asks for the
 * camera, checks a code, looks the tree up, and reads a code from a gallery
 * picture. Shared by the owner's scanner and the roaster's, which look
 * different but must accept and reject codes the same way.
 *
 * The code only carries the tree's id, so the tree is looked up directly
 * (GET /api/coffee-trees/<id>) rather than through a farm.
 */
export function useTreeQrScan(onTree: (tree: CoffeeTree) => void) {
    const [permission, setPermission] = useState<'checking' | 'granted' | 'denied'>('checking');
    const [status, setStatus] = useState<TreeScanStatus>({ kind: 'scanning' });
    // A code keeps firing onReadCode for as long as it's in frame; this is
    // the one thing standing between that and firing the lookup (and the
    // eventual navigation) more than once for the same code. It also covers
    // the gallery path, so a picture can't be read while a lookup is running.
    const busy = useRef(false);

    useEffect(() => {
        let cancelled = false;

        async function requestPermission() {
            if (Platform.OS !== 'android') {
                setPermission('granted'); // iOS isn't part of this project's target platform
                return;
            }
            const outcome = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
            if (!cancelled) {
                setPermission(outcome === PermissionsAndroid.RESULTS.GRANTED ? 'granted' : 'denied');
            }
        }

        requestPermission();
        return () => {
            cancelled = true;
        };
    }, []);

    /** Checks what a code says and opens that tree, or explains why it can't. */
    const openTree = useCallback(async (value: string) => {
        const treeId = parseTreeCode(value);
        if (!treeId) {
            setStatus({ kind: 'error', message: NOT_A_TREE_CODE });
            return;
        }

        busy.current = true;
        setStatus({ kind: 'looking-up' });
        try {
            onTree(await getCoffeeTreeById(treeId));
        } catch (cause) {
            const notFound = cause instanceof ApiError && cause.status === 404;
            setStatus({
                kind: 'error',
                message: notFound
                    ? "This tree's QR code doesn't match any tree you can view."
                    : describeApiError(cause, {}, 'Could not look up this tree. Try again.'),
            });
            busy.current = false;
        }
    }, [onTree]);

    function readCode(value: string) {
        if (busy.current) return;
        openTree(value);
    }

    async function uploadImage() {
        if (busy.current) return;

        busy.current = true;
        setStatus({ kind: 'reading-image' });
        const result = await chooseQrImage();
        busy.current = false;

        switch (result.status) {
            case 'found':
                openTree(result.value);
                return;
            case 'cancelled':
                setStatus({ kind: 'scanning' });
                return;
            case 'no-code':
                setStatus({ kind: 'error', message: 'No QR code could be found in that picture.' });
                return;
            case 'unsupported':
                setStatus({ kind: 'error', message: 'That picture could not be read. Try a PNG or JPEG.' });
                return;
            case 'failed':
                setStatus({ kind: 'error', message: result.reason });
                return;
        }
    }

    const working = status.kind === 'looking-up' || status.kind === 'reading-image';

    return { permission, status, working, readCode, uploadImage };
}
