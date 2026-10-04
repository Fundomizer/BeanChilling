import { AppTable, type AppTableColumn } from "@/components/AppTable";
import PageHeader from "@/components/PageHeader";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { sampleActivityLogs } from "@/services/sampleData";
import type { activityLog } from "@/types/monitoring";
import { Button } from "react-aria-components";

export default function UserActivityLogsPage() {

    const logColumns: AppTableColumn<activityLog>[] = [
        { key: "username", label: "User", render: (log) => log.username },
        { key: "userRole", label: "Role", render: (log) => log.userRole },
        { key: "action", label: "Action", render: (log) => log.action },
        { key: "resource", label: "Resource", render: (log) => log.resource },
        { key: "timestamp", label: "Time", render: (log) => log.timestamp },
    ];

    return (
        <>
            <PageHeader header="User Activity Logs" description="Track actions and changes made by every user." right={<Button>Refresh</Button>}></PageHeader>
            <AppCardWrapper>
                <AppTable tableLabel="activityLogs" columns={logColumns} items={sampleActivityLogs} getRowKey={(log) => log.id} />
            </AppCardWrapper>
        </>
    )
}