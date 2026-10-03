import { AppTable, type AppTableColumn } from "@/components/AppTable";
import type { activityLogs } from "@/types/logs";

export default function UserActivityLogsPage() {

    // Activity logs
    const activityLogs: activityLogs[] = [
        {
            id: "1",
            action: "Updated boundary",
            username: "Amara Okafor",
            userRole: "Farmer",
            resource: "Kivu Highlands",
            timestamp: "2026-10-01T15:28:00Z",
        },
        {
            id: "2",
            action: "Added tree records",
            username: "Mateo Silva",
            userRole: "Roaster",
            resource: "Finca La Esperanza",
            timestamp: "2026-10-01T15:12:00Z",
        },
        {
            id: "3",
            action: "Exported report",
            username: "Hannah Lee",
            userRole: "Farmer",
            resource: "North Peak Estate",
            timestamp: "2026-10-01T14:30:00Z",
        },
        {
            id: "4",
            action: "Updated user role",
            username: "Maya Chen",
            userRole: "Admin",
            resource: "Mateo Silva",
            timestamp: "2026-10-01T13:30:00Z",
        },
        {
            id: '5',
            action: "Created farm profile",
            username: "Samuel Torres",
            userRole: "Farmer",
            resource: "Emerald Valley Farm",
            timestamp: "2026-10-01T12:45:00Z",
        },
        {
            id: '6',
            action: "Approved certification",
            username: "Olivia Wright",
            userRole: "Admin",
            resource: "Rainforest Alliance Certificate",
            timestamp: "2026-10-01T11:20:00Z",
        },
        {
            id: '7',
            action: "Uploaded harvest report",
            username: "Carlos Mendoza",
            userRole: "Farmer",
            resource: "September Harvest Report",
            timestamp: "2026-10-01T10:55:00Z",
        },
        {
            id: '8',
            action: "Added quality assessment",
            username: "Keiko Tanaka",
            userRole: "Roaster",
            resource: "Lot #BC-2401",
            timestamp: "2026-10-01T09:40:00Z",
        },
        {
            id: '9',
            action: "Archived farm record",
            username: "Daniel Kim",
            userRole: "Admin",
            resource: "Sunrise Plantation",
            timestamp: "2026-10-01T08:15:00Z",
        },
        {
            id: '10',
            action: "Updated crop data",
            username: "Grace Njeri",
            userRole: "Farmer",
            resource: "Mountain View Estate",
            timestamp: "2026-10-01T07:50:00Z",
        },
    ]; // TODO this is a sample data as of the moment

    const logColumns: AppTableColumn<activityLogs>[] = [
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