import { PermissionsAndroid, Platform } from 'react-native';
import { DocumentDirectoryPath, DownloadDirectoryPath, downloadFile, scanFile, unlink } from '@dr.pogodin/react-native-fs';
import { getEffectiveApiBase } from '../apiBaseOverride';
import { getJson } from '../apiClient';
import { getAccessToken } from '../auth/session';
import { getConnectivity } from '../offline/connectivity';

/**
 * The owner's "Export to Excel" (GET /api/farms/<id>/export): the farm, its
 * trees and harvests as an .xlsx file, saved where the phone's Files app and
 * Excel or Sheets can open it -- the Downloads folder on Android.
 */

export type ExportResult =
    | { status: 'saved'; fileName: string; folder: string }
    | { status: 'offline' }
    | { status: 'failed'; reason: string }

/** Android 9 and older still need the storage permission to write Downloads. */
async function canWriteDownloads(): Promise<boolean> {
    if (Platform.OS !== 'android' || Number(Platform.Version) >= 29) return true
    const outcome = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE)
    return outcome === PermissionsAndroid.RESULTS.GRANTED
}

function download(farmId: string, toFile: string) {
    const token = getAccessToken()
    return downloadFile({
        // A blank id: every farm of the owner (Settings › Export to Excel)
        fromUrl: `${getEffectiveApiBase()}/api/farms/${farmId ? `${farmId}/` : ''}export`,
        toFile,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).promise
}

/**
 * The file's name: the farm code and the phone's local date and time to the
 * second. It used UTC to the minute, so exports in the same minute overwrote
 * each other and an 11:27 export was named 0327 (QA 2026-11-09, B9).
 */
export function exportFileName(farmId: string, farmCode: string | undefined, now: Date): string {
    const two = (n: number) => String(n).padStart(2, '0')
    const stamp = `${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}-`
        + `${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}`
    return `${farmCode || `farm-${farmId}`}-beanchilling-${stamp}.xlsx`
}

export async function exportFarm(farmId: string, farmCode: string | undefined): Promise<ExportResult> {
    // Built by the server from the live records, so there's nothing to offer offline
    if (getConnectivity() === 'offline') return { status: 'offline' }
    if (!(await canWriteDownloads())) return { status: 'failed', reason: 'The app needs permission to save files.' }

    const onAndroid = Platform.OS === 'android'
    const folder = onAndroid ? DownloadDirectoryPath : DocumentDirectoryPath
    const fileName = exportFileName(farmId, farmCode, new Date())
    const path = `${folder}/${fileName}`

    try {
        let result = await download(farmId, path)
        if (result.statusCode === 401) {
            // An expired access token: any API read refreshes it, then try once more
            await getJson('/api/auth/me')
            result = await download(farmId, path)
        }
        if (result.statusCode !== 200) {
            await unlink(path).catch(() => undefined)
            return { status: 'failed', reason: `The server couldn't make the file (error ${result.statusCode}).` }
        }
        // So it shows up in the Files app straight away
        if (onAndroid) await scanFile(path).catch(() => undefined)
        return { status: 'saved', fileName, folder: onAndroid ? 'Downloads' : 'Files › BeanChilling' }
    } catch (cause) {
        await unlink(path).catch(() => undefined)
        return { status: 'failed', reason: cause instanceof Error ? cause.message : "Couldn't save the file." }
    }
}

/** Settings › Export to Excel: every farm, tree and harvest in one file. */
export function exportAllFarms(): Promise<ExportResult> {
    return exportFarm('', 'my-farms')
}
