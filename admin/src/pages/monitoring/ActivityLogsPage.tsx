import RefreshIcon from "@/assets/icons/refresh-icon.svg?react";
import AppDropDownFilters from "@/components/AppDropDownFilter";
import { AppTable, type AppTableColumn } from "@/components/AppTable";
import { EmptyTable, ErrorTable, LoadingTable } from "@/components/AppTableStates";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { DATE_RANGE_OPTIONS, ROLE_OPTIONS } from "@/constants/searchFilterVars";
import { useRoleFilter } from "@/hooks/filters/useRoleFilter";
import { useDateRangeFilter } from "@/hooks/useDateRangeFilter";
import { useLogs } from "@/hooks/useLogs";
import type { ActivityLog } from "@/types/monitoring";

const getLogTime = (log: ActivityLog): Date | null => {
    const time = new Date(`${log.date}T${log.time}Z`);
    return Number.isNaN(time.getTime()) ? null : time;
};

export default function UserActivityLogsPage() {

    const logColumns: AppTableColumn<ActivityLog>[] = [
        { key: "username", label: "User", render: (log) => log.username },
        { key: "userRole", label: "User Type", render: (log) => log.userRole },
        { key: "action", label: "Action", render: (log) => log.action },
        { key: "description", label: "Description", render: (log) => log.actionDescription },
        { key: "date", label: "Date", render: (log) => `${log.date}` },
        { key: "time", label: "Time", render: (log) => `${log.time}` },
        { key: "farm", label: "Farm Accessed", render: (log) => log.resource },
    ];

    const { logs: activityLogs, isLoading, error, refetch } = useLogs();
    const { role, setRole, filtered: roleFiltered } = useRoleFilter<ActivityLog>(activityLogs, (l) => l.userRole);
    const { dateRange, setDateRange, filtered } = useDateRangeFilter(roleFiltered, getLogTime);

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
                        <ErrorTable message={error} onPress={refetch}></ErrorTable>
                    </AppCardWrapper>
                ) : isLoading ? (
                    <AppCardWrapper>
                        <LoadingTable></LoadingTable>
                    </AppCardWrapper>
                ) : activityLogs.length > 0 ? (
                    <AppCardWrapper>
                        <AppTable
                            tableLabel="activityLogs"
                            columns={logColumns}
                            items={filtered}
                            searchKeys={["username", "userRole", "resource", "actionDescription", "action", "time", "date"]}
                            getRowKey={(log) => log.id}
                            filters={
                                <>
                                    <AppDropDownFilters
                                        label="User Type"
                                        items={ROLE_OPTIONS}
                                        getItemLabel={(log) => (log === "All" ? "All User Types" : log)}
                                        selected={role}
                                        onChange={setRole}
                                    />
                                    <AppDropDownFilters
                                        label="Date"
                                        items={DATE_RANGE_OPTIONS}
                                        getItemLabel={(o) => o.label}
                                        getItemKey={(o) => o.value}
                                        selected={dateRange}
                                        onChange={setDateRange}
                                    />
                                </>

                            }
                        />
                    </AppCardWrapper>
                ) : (
                    <AppCardWrapper>
                        <EmptyTable></EmptyTable>
                    </AppCardWrapper>
                )
            }
        </>
    )
}