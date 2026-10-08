import { AppTable, type AppTableColumn } from "@/components/AppTable";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { sampleFailedLogins } from "@/services/sampleData";
import type { FailedLogins } from "@/types/monitoring";
import { useState } from "react";
import RefreshIcon from "@/assets/icons/refresh-icon.svg?react"

export default function FailedLoginAttemptsPage() {
    const failedLoginTableColumns: AppTableColumn<FailedLogins>[] = [
        { key: "user", label: "User", render: (fl) => `${fl.user.fname} ${fl.user.lname}` },
        { key: "location", label: "Location", render: (fl) => fl.location },
        { key: "ip", label: "IP", render: (fl) => fl.ip },
        { key: "attempts", label: "Attempts", render: (fl) => fl.attempts },
        { key: "dateTime", label: "Date & Time", render: (fl) => `${fl.date} ${fl.time}` },
        {
            key: "action",
            label: "Action",
            render: (fl) => <Button color="secondary" onPress={() => handleSendRecovery(fl)}>Send Recovery</Button>,
        },
    ];

    function handleSendRecovery(entry: FailedLogins) {
        // TODO implement this later on
    }

    const [fLogins, setFailedLogins] = useState<FailedLogins[]>(sampleFailedLogins)


    return (
        <>
            <PageHeader
                header="Failed Login Attempts"
                description="Review failed authentication attempts and secure accounts."
                right={
                    <Button color="secondary" iconLeading={RefreshIcon} onPress={() => handleRefresh()}>
                        Refresh
                    </Button>}
            />
            <AppCardWrapper>
                <AppTable
                    tableLabel="Failed login attempts"
                    columns={failedLoginTableColumns}
                    getRowKey={(fl) => fl.id}
                    items={fLogins}
                    searchKeys={[(fl) => `${fl.user.fname} ${fl.user.lname}`, "location", "ip"]}
                />
            </AppCardWrapper>
        </>
    );

    function handleRefresh() {
        // TODO implement refresh later on
    }
}