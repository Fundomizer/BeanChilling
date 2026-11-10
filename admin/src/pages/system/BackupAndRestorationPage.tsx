import CheckIcon from "@/assets/icons/check-icon.svg?react";
import DatabaseIcon from "@/assets/icons/database-icon.svg?react";
import { AppTable, type AppTableColumn } from "@/components/AppTable";
import { EmptyTable, ErrorTable, LoadingTable } from "@/components/AppTableStates";
import PageHeader from "@/components/PageHeader";
import { Badge } from "@/components/untitled-ui/base/badges/badges";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { createBackup, downloadBackup, getBackups, type Backup } from "@/services/backup_services";
import "@/styles/pages/backups-restoration.css";
import { useCallback, useEffect, useState } from "react";

/**
 * Real backups (paper Table 8: "As a System Administrator, I should be able
 * to perform backups"). Replaces the sample data this page used to show. A
 * backup is the whole database as one file on the server; it can be downloaded
 * from here. Restoring is done by a person on the server on purpose.
 */
export default function BackupAndRestorationPage() {
    const [backups, setBackups] = useState<Backup[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [creating, setCreating] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false;
        getBackups()
            .then((list) => !cancelled && setBackups(list))
            .catch((err) => !cancelled && setError(`Error Loading: ${err}`));
        return () => {
            cancelled = true;
        };
    }, [reloadKey]);

    const refetch = useCallback(() => {
        setError(null);
        setReloadKey((k) => k + 1);
    }, []);

    const handleCreate = async () => {
        setCreating(true);
        setActionError(null);
        try {
            const made = await createBackup();
            setBackups((list) => [made, ...(list ?? [])]);
        } catch (err) {
            setActionError(`Couldn't create a backup: ${err}`);
        } finally {
            setCreating(false);
        }
    };

    const handleDownload = (name: string) => {
        setActionError(null);
        downloadBackup(name).catch((err) => setActionError(`Couldn't download ${name}: ${err}`));
    };

    const columns: AppTableColumn<Backup>[] = [
        {
            key: "backupName",
            label: "Backup",
            render: (b) => (
                <div>
                    <p className="backup-name">{b.name}</p>
                    <p className="backup-type">Whole database</p>
                </div>
            ),
        },
        { key: "dateTime", label: "Date & Time", render: (b) => b.createdAt.toLocaleString() },
        { key: "size", label: "Size", render: (b) => formatSize(b.sizeBytes) },
        { key: "status", label: "Status", render: () => <Badge color="success">Complete</Badge> },
        {
            key: "action",
            label: "Action",
            render: (b) => <Button color="secondary" onClick={() => handleDownload(b.name)}>Download</Button>,
        },
    ];

    const latest = backups?.[0];
    const totalBytes = (backups ?? []).reduce((sum, b) => sum + b.sizeBytes, 0);

    return (
        <>
            <PageHeader
                header="Backups"
                description="Save a copy of the whole database and download it. Tree photos are kept in Dropbox and are not in the file."
                right={<Button color="primary" onClick={handleCreate} isLoading={creating} isDisabled={creating}>Create backup</Button>}
            />

            {actionError && <p className="mb-4 text-sm text-error-primary">{actionError}</p>}

            <div className="backup-top-row">
                <AppCardWrapper className="backup-status-card">
                    <div className="backup-status-icon">{<CheckIcon />}</div>
                    <div className="backup-status-content">
                        {latest ? <Badge color="success">Backed up</Badge> : <Badge color="warning">No backup yet</Badge>}
                        <p className="backup-status-title">
                            {latest ? "Latest backup" : "Create the first backup"}
                        </p>
                        <p className="backup-status-subtitle">
                            {latest ? latest.createdAt.toLocaleString() : "Nothing has been backed up on this server yet."}
                        </p>
                    </div>
                </AppCardWrapper>

                <AppCardWrapper
                    className="backup-storage-card"
                    header={{ title: "Backup files", description: "Kept on the server", icon: <DatabaseIcon /> }}
                >
                    <div className="backup-storage-body">
                        <p className="backup-storage-amount">
                            {backups ? backups.length : "–"} <span className="backup-storage-max">{backups?.length === 1 ? "file" : "files"}</span>
                        </p>
                        <p className="backup-storage-percent">{formatSize(totalBytes)} in total</p>
                    </div>
                </AppCardWrapper>
            </div>

            <AppCardWrapper header={{ title: "Backups", description: "Newest first" }}>
                {error ? (
                    <ErrorTable message={error} onPress={refetch} />
                ) : !backups ? (
                    <LoadingTable />
                ) : backups.length === 0 ? (
                    <EmptyTable />
                ) : (
                    <AppTable tableLabel="Backups" columns={columns} items={backups} getRowKey={(b) => b.name} />
                )}
            </AppCardWrapper>
        </>
    );
}

function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
