import { AppTable, type AppTableColumn } from "@/components/AppTable";
import { activityLogs } from "@/services/sampleData";
import type { activityLog } from "@/types/logs";

export default function UserActivityLogsPage() {

    const logColumns: AppTableColumn<activityLog>[] = [
        { key: "username", label: "User", render: (l) => l.username },
        { key: "userRole", label: "Role", render: (l) => l.userRole },
        { key: "action", label: "Action", render: (l) => l.action },
        { key: "resource", label: "Resource", render: (l) => l.resource },
        { key: "timestamp", label: "Time", render: (l) => l.timestamp },
    ];

    return (
        <div>
            <p>Welcome to the user activity page</p>
            <AppTable tableLabel="Activity logs" columns={logColumns} items={activityLogs} getRowKey={(l) => l.id} />
        </div>
    )
}