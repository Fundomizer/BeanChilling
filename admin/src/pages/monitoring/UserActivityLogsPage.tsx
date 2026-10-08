import AppDropDownFilters from "@/components/AppDropDownFilter";
import { AppTable, type AppTableColumn } from "@/components/AppTable";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { roleOptions } from "@/constants/searchFilterVars";
import { useRoleFilter } from "@/hooks/filters/useRoleFilter";
import { sampleActivityLogs } from "@/services/sampleData";
import type { ActivityLog } from "@/types/monitoring";
import { useState } from "react";
import RefreshIcon from "@/assets/icons/refresh-icon.svg?react"

export default function UserActivityLogsPage() {

    const logColumns: AppTableColumn<ActivityLog>[] = [
        { key: "username", label: "User", render: (log) => log.username },
        { key: "userRole", label: "Role", render: (log) => log.userRole },
        { key: "action", label: "Action", render: (log) => log.action },
        { key: "resource", label: "Resource", render: (log) => log.resource },
        { key: "timestamp", label: "Time", render: (log) => log.timestamp },
    ];

    const [activityLogs, setActivityLogs] = useState(sampleActivityLogs);
    const { role, setRole, filtered: roleFiltered } = useRoleFilter<ActivityLog>(activityLogs, (l) => l.userRole);

    function handleRefresh() {
        // TODO: refetch server errors
    }

    return (
        <>
            <PageHeader
                header="User Activity Logs"
                description="Track actions and changes made by every user."
                right={
                    <Button color="secondary" iconLeading={RefreshIcon} onPress={handleRefresh}>Refresh</Button>
                }>

            </PageHeader>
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