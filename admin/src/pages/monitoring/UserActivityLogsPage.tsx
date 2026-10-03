import AppTable from "@/components/AppTable"
import type { activityLogs } from "@/types/logs";
import { useState } from "react";

export default function UserActivityLogsPage() {

    const activityLogs: activityLogs[] = [
        {
            action: "Updated boundary",
            username: "Amara Okafor",
            userRole: "Farmer",
            resource: "Kivu Highlands",
            timestamp: "2026-10-01T15:28:00Z",
        },
        {
            action: "Added tree records",
            username: "Mateo Silva",
            userRole: "Roaster",
            resource: "Finca La Esperanza",
            timestamp: "2026-10-01T15:12:00Z",
        },
        {
            action: "Exported report",
            username: "Hannah Lee",
            userRole: "Farmer",
            resource: "North Peak Estate",
            timestamp: "2026-10-01T14:30:00Z",
        },
        {
            action: "Updated user role",
            username: "Maya Chen",
            userRole: "Admin",
            resource: "Mateo Silva",
            timestamp: "2026-10-01T13:30:00Z",
        },
        {
            action: "Created farm profile",
            username: "Samuel Torres",
            userRole: "Farmer",
            resource: "Emerald Valley Farm",
            timestamp: "2026-10-01T12:45:00Z",
        },
        {
            action: "Approved certification",
            username: "Olivia Wright",
            userRole: "Admin",
            resource: "Rainforest Alliance Certificate",
            timestamp: "2026-10-01T11:20:00Z",
        },
        {
            action: "Uploaded harvest report",
            username: "Carlos Mendoza",
            userRole: "Farmer",
            resource: "September Harvest Report",
            timestamp: "2026-10-01T10:55:00Z",
        },
        {
            action: "Added quality assessment",
            username: "Keiko Tanaka",
            userRole: "Roaster",
            resource: "Lot #BC-2401",
            timestamp: "2026-10-01T09:40:00Z",
        },
        {
            action: "Archived farm record",
            username: "Daniel Kim",
            userRole: "Admin",
            resource: "Sunrise Plantation",
            timestamp: "2026-10-01T08:15:00Z",
        },
        {
            action: "Updated crop data",
            username: "Grace Njeri",
            userRole: "Farmer",
            resource: "Mountain View Estate",
            timestamp: "2026-10-01T07:50:00Z",
        },
    ]; // TODO this is a sample data as of the moment

    const tableHeaders = ["user", "role", "action", "resource", "time"]
    const [logs, setLogs] = useState<activityLogs[]>(activityLogs)

    return (
        <div>
            <p>Welcome to the user activity page</p>
            <AppTable headers={tableHeaders} tableLabel="userActivityLogs" items={logs}></AppTable>
        </div>
    )
}