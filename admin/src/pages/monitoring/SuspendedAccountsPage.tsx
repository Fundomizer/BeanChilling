import AppDropDown from "@/components/AppDropDownFilter";
import { AppTable, type AppTableColumn } from "@/components/AppTable";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { dateRangeOptions, roleOptions } from "@/constants/searchFilterVars";
import { useRoleFilter } from "@/hooks/filters/useRoleFilter";
import { sampleSuspendedAccounts } from "@/services/sampleData";
import type { SuspendedAccounts } from "@/types/monitoring";
import type { DateRangeOption } from "@/types/searchFilters";
import { useState } from "react";
import RefreshIcon from "@/assets/icons/refresh-icon.svg?react"

export default function SuspendedUsersPage() {
    const [suspendedAccounts, setSuspendedAccounts] = useState<SuspendedAccounts[]>(sampleSuspendedAccounts);
    const [dateRange, setDateRange] = useState<DateRangeOption>(dateRangeOptions[1]);

    const { role, setRole, filtered: roleFiltered } = useRoleFilter(suspendedAccounts, (sa) => sa.user.role);

    const columns: AppTableColumn<SuspendedAccounts>[] = [
        { key: "user", label: "User", render: (sa) => `${sa.user.fname} ${sa.user.lname}` },
        { key: "role", label: "Role", render: (sa) => sa.user.role },
        { key: "reason", label: "Reason", render: (sa) => sa.reason },
        { key: "dateSuspended", label: "Date Suspended", render: (sa) => `${sa.dateSuspended} ${sa.timeSuspended}` },
        {
            key: "action",
            label: "Action",
            render: (sa) => <Button color="secondary" onPress={() => handleReactivate(sa)}>Reactivate</Button>,
        },
    ];

    function handleReactivate(entry: SuspendedAccounts) {
        // TODO: call reactivate-account API with entry.user.id
    }

    function handleRefresh() {
        // TODO: refetch suspended accounts
    }

    return (
        <>
            <PageHeader
                header="Suspended Accounts"
                description="Review suspended accounts and restore access when appropriate."
                right={<Button color="secondary" iconLeading={RefreshIcon} onPress={handleRefresh}>Refresh</Button>}
            />
            <AppCardWrapper>
                <AppTable
                    tableLabel="Suspended accounts"
                    columns={columns}
                    getRowKey={(sa) => sa.id}
                    items={roleFiltered}
                    searchKeys={[(sa) => `${sa.user.fname} ${sa.user.lname}`, "reason"]}
                    searchPlaceholder="Search records..."
                    filters={
                        <>
                            <AppDropDown
                                label="All roles"
                                items={roleOptions}
                                getItemLabel={(r) => (r === "All" ? "All roles" : r)}
                                selected={role}
                                onChange={setRole}
                            />
                            <AppDropDown
                                label="Last 30 days"
                                items={dateRangeOptions}
                                getItemLabel={(o) => o.label}
                                getItemKey={(o) => o.value}
                                selected={dateRange}
                                onChange={setDateRange}
                            />
                        </>
                    }
                />
            </AppCardWrapper>
        </>
    );
}