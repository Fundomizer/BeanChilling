import RefreshIcon from "@/assets/icons/refresh-icon.svg?react";
import AppDropDownFilters from "@/components/AppDropDownFilter";
import { AppTable, type AppTableColumn } from "@/components/AppTable";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { roleOptions } from "@/constants/searchFilterVars";
import { useRoleFilter } from "@/hooks/filters/useRoleFilter";
import { useLogs } from "@/hooks/useLogs";
import type { ActivityLog } from "@/types/monitoring";

export default function UserActivityLogsPage() {

    const logColumns: AppTableColumn<ActivityLog>[] = [
        { key: "username", label: "User", render: (log) => log.username },
        { key: "userRole", label: "User Type", render: (log) => log.userRole },
        { key: "action", label: "Action", render: (log) => log.action },
        { key: "description", label: "Description", render: (log) => log.actionDescription },
        { key: "date", label: "Date", render: (log) => `${log.date}` },
        { key: "time", label: "Time", render: (log) => `${log.time}` },

    ];

    const { logs: activityLogs, isLoading, error, refetch } = useLogs();
    const { role, setRole, filtered: roleFiltered } = useRoleFilter<ActivityLog>(activityLogs, (l) => l ? l.userRole : "Unkown Role");

    return (
        <>
            <PageHeader
                header="User Activity Logs"
                description="Track actions and changes made by every user."
                right={
                    <Button color="secondary" iconLeading={RefreshIcon} onPress={refetch}>Refresh</Button>
                }>
            </PageHeader>
            {
                error ? (
                    <AppCardWrapper>
                        <p role="alert">{error}</p>
                        <Button onPress={refetch}>Try again</Button>
                    </AppCardWrapper>
                ) : isLoading ? (
                    <AppCardWrapper className="px-2 py-2"><p>Loading users...</p></AppCardWrapper>
                ) : (
                    <AppCardWrapper>
                        <AppTable
                            tableLabel="activityLogs"
                            columns={logColumns}
                            items={roleFiltered}
                            searchKeys={["username", "userRole", "resource"]}
                            getRowKey={(log) => log.id}
                            filters={
                                <AppDropDownFilters
                                    label="User Type"
                                    items={roleOptions}
                                    getItemLabel={(log) => (log === "All" ? "All User Types" : log)}
                                    selected={role}
                                    onChange={setRole}
                                />
                            }
                        />
                    </AppCardWrapper>
                )
            }
        </>
    )
}