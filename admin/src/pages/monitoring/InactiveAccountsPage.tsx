import { AppTable, type AppTableColumn } from "@/components/AppTable";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import type { InactiveAccounts } from "@/types/monitoring";
import { sampleInactiveAccounts } from "@/services/sampleData";
import { useState } from "react";
import RefreshIcon from "@/assets/icons/refresh-icon.svg?react"

export default function InactiveAccountsPage() {
    const [inactiveAccounts, setInactiveAccounts] = useState<InactiveAccounts[]>(sampleInactiveAccounts);

    const inactiveAccountTableColumns: AppTableColumn<InactiveAccounts>[] = [
        { key: "user", label: "User", render: (ia) => `${ia.user.fname} ${ia.user.lname}` },
        { key: "role", label: "Role", render: (ia) => ia.user.role },
        { key: "inactiveFor", label: "Inactive for", render: (ia) => ia.timeInactive },
        {
            key: "action",
            label: "Actions",
            render: (ia) => <Button color="secondary" onPress={() => handleSendReminder(ia)}>Send Reminder</Button>,
        },
    ];

    function handleSendReminder(entry: InactiveAccounts) {
        // TODO: call reminder-email API with entry.user.id
    }

    function handleRefresh() {
        // TODO: refetch inactive accounts
    }

    return (
        <>
            <PageHeader
                header="Inactive Accounts"
                description="Re-engage or suspend accounts with extended inactivity."
                right={<Button color="secondary" iconLeading={RefreshIcon} onPress={handleRefresh}>Refresh</Button>}
            />
            <AppCardWrapper>
                <AppTable
                    tableLabel="Inactive accounts"
                    columns={inactiveAccountTableColumns}
                    getRowKey={(ia) => ia.id}
                    searchKeys={[(ia) => `${ia.user.fname} ${ia.user.lname}`, (ia) => ia.user.role]}
                    items={inactiveAccounts}
                />
            </AppCardWrapper>
        </>
    );
}