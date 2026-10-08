import PageHeader from "@/components/PageHeader";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import "@/styles/pages/backups-restoration.css"
import checkIcon from "@/assets/icons/check-icon.svg?react";
import databaseIcon from "@/assets/icons/database-icon.svg?react";
import { Badge } from "@/components/untitled-ui/base/badges/badges";
import { ProgressBar } from "@/components/untitled-ui/base/progress-indicators/progress-indicators";
import { createElement, useState } from "react";
import { AppTable, type AppTableColumn } from "@/components/AppTable";
import type { SystemBackup } from "@/types/system";
import type { BadgeColors } from "@/components/untitled-ui/base/badges/badge-types";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import { sampleBackups } from "@/services/sampleData";



export default function BackupAndRestorationPage() {
    const [backupStorageUsage] = useState(18.4);
    const [maxBackupStorage] = useState(50);
    const [backups, setBackups] = useState<SystemBackup[]>(sampleBackups)

    const backupTableColumns: AppTableColumn<SystemBackup>[] = [
        {
            key: "backupName",
            label: "Backup name",
            render: (b) => (
                <div>
                    <p className="backup-name">{b.name}</p>
                    <p className="backup-type">{b.type} backup</p>
                </div>
            ),
        },
        { key: "dateTime", label: "Date & Time", render: (b) => `${b.date} ${b.time}` },
        { key: "contents", label: "Contents", render: (b) => b.contents.join(", ") },
        { key: "size", label: "Size", render: (b) => `${b.size} GB` },
        {
            key: "status",
            label: "Status",
            render: (b) => {
                let color: BadgeColors = "gray";
                switch (b.status) {
                    case "Complete":
                        color = "success";
                        break;
                    case "Failed":
                        color = "error";
                        break;
                    case "In Progress":
                        color = "warning";
                        break;
                }
                return <Badge color={color}>{b.status}</Badge>;
            },
        },
        {
            key: "action",
            label: "Action",
            render: () => (
                <Button color="secondary" iconLeading={createElement(() => <span>↻</span>)}>Restore</Button>

            ),
        },
    ];

    const percentUsed = Math.round((backupStorageUsage / maxBackupStorage) * 100);


    return (
        <>
            <PageHeader
                header="Backup & restoration"
                description="Protect and restore your application data and configurations."
                right={<Button color="secondary">Create backup</Button>}
            />

            <div className="backup-top-row">
                <AppCardWrapper className="backup-status-card">
                    <div className="backup-status-icon">{createElement(checkIcon)}</div>
                    <div className="backup-status-content">
                        <Badge color="success">Backup healthy</Badge>
                        <p className="backup-status-title">Your data is protected</p>
                        <p className="backup-status-subtitle">Last automatic backup completed today at 08:42 UTC.</p>
                        <div className="backup-status-meta">
                            <div className="backup-meta-item">
                                <p className="backup-meta-label">Next backup</p>
                                <p className="backup-meta-value">Tomorrow, 08:00</p>
                            </div>
                            <div className="backup-meta-item">
                                <p className="backup-meta-label">Retention</p>
                                <p className="backup-meta-value">30 days</p>
                            </div>
                        </div>
                    </div>
                </AppCardWrapper>

                <AppCardWrapper
                    className="backup-storage-card"
                    header={{ title: "Backup storage", description: "Secure cloud storage", icon: createElement(databaseIcon) }}
                >
                    <div className="backup-storage-body">
                        <p className="backup-storage-amount">
                            {backupStorageUsage} GB <span className="backup-storage-max">of {maxBackupStorage} GB</span>
                        </p>
                        <ProgressBar value={backupStorageUsage} min={0} max={maxBackupStorage} />
                        <p className="backup-storage-percent">{percentUsed}% used</p>
                    </div>
                </AppCardWrapper>
            </div>

            <AppCardWrapper header={{ title: "Restore points", description: "Select a snapshot to restore your system" }}>
                <AppTable
                    tableLabel="System backups"
                    columns={backupTableColumns}
                    items={backups}
                    getRowKey={(b) => `${b.id}`}
                />
            </AppCardWrapper>
        </>
    );
}