import { AppTable, type AppTableColumn } from "@/components/AppTable";
import { sampleActivityLogs } from "@/services/sampleData";
import type { activityLog } from "@/types/logs";

export default function UserActivityLogsPage() {

    const logColumns: AppTableColumn<activityLog>[] = [
        { key: "username", label: "User", render: (log) => log.username },
        { key: "userRole", label: "Role", render: (log) => log.userRole },
        { key: "action", label: "Action", render: (log) => log.action },
        { key: "resource", label: "Resource", render: (log) => log.resource },
        { key: "timestamp", label: "Time", render: (log) => log.timestamp },
    ];

    return (
        <div>
            <p>Welcome to the user activity page</p>
            <AppTable tableLabel="activityLogs" columns={logColumns} items={sampleActivityLogs} getRowKey={(log) => log.id} />
        </div>
    )
}