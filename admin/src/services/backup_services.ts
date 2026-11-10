import { apiDownload, apiFetch } from "./client_services";

/** One backup file on the server (admin_services/backup_service.py). */
export interface Backup {
    name: string,
    createdAt: Date,
    sizeBytes: number,
}

interface BackupDto {
    name: string,
    created_at: string,
    size_bytes: number,
}

const toBackup = (dto: BackupDto): Backup => ({
    name: dto.name,
    createdAt: new Date(dto.created_at),
    sizeBytes: dto.size_bytes,
})

export async function getBackups(): Promise<Backup[]> {
    const response = await apiFetch<{ backups: BackupDto[] }>("/admin/system/backups", { method: "GET" })
    return response.backups.map(toBackup)
}

export async function createBackup(): Promise<Backup> {
    return toBackup(await apiFetch<BackupDto>("/admin/system/backups", { method: "POST" }))
}

/** Saves the backup file to the admin's computer. */
export async function downloadBackup(name: string): Promise<void> {
    const blob = await apiDownload(`/admin/system/backups/${encodeURIComponent(name)}`)
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = name
    link.click()
    URL.revokeObjectURL(url)
}
