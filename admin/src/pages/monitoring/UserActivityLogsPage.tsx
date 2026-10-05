import AppDropDownFilters from "@/components/AppDropDownFilter";
import { AppTable, type AppTableColumn } from "@/components/AppTable";
import PageHeader from "@/components/PageHeader";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { roleOptions } from "@/constants/roles";
import { sampleActivityLogs } from "@/services/sampleData";
import type { activityLog, roleDropDownOptions } from "@/types/monitoring";
import { useMemo, useState } from "react";
import { Button } from "react-aria-components";

export default function UserActivityLogsPage() {

    const logColumns: AppTableColumn<activityLog>[] = [
        { key: "username", label: "User", render: (log) => log.username },
        { key: "userRole", label: "Role", render: (log) => log.userRole },
        { key: "action", label: "Action", render: (log) => log.action },
        { key: "resource", label: "Resource", render: (log) => log.resource },
        { key: "timestamp", label: "Time", render: (log) => log.timestamp },
    ];

    const [activityLogs, setActivityLogs] = useState(sampleActivityLogs);
    const [role, setRole] = useState<roleDropDownOptions>("All");

    const roleFiltered = useMemo(
        () => (role === "All" ? activityLogs : activityLogs.filter((u) => u.userRole === role)),
        [role]
    );

    return (
        <>
            <PageHeader header="User Activity Logs" description="Track actions and changes made by every user." right={<Button>Refresh</Button>}></PageHeader>
            <AppCardWrapper>
                <AppTable
                    tableLabel="activityLogs"
                    columns={logColumns}
                    items={roleFiltered}
                    searchKeys={["username", "userRole", "resource"]}
                    getRowKey={(log) => log.id}
                    filters={
                        <AppDropDownFilters
                            label="All roles"
                            items={roleOptions}
                            getItemLabel={(log) => (log === "All" ? "All roles" : log)}
                            selected={role}
                            onChange={setRole}
                        />
                    }
                />
            </AppCardWrapper>
        </>
    )
}