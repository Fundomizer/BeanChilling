import { AppList, AppListItem } from "@/components/AppListItems";
import PageHeader from "@/components/PageHeader";
import { Toggle } from "@/components/untitled-ui/base/toggle/toggle";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { createElement, useState } from "react";

import serverIcon from "@/assets/icons/server-icon.svg?react"
import { Button } from "@/components/untitled-ui/base/buttons/button";

export default function SettingsPage() {

    const [serverAccess, setServerAccess] = useState<boolean>(true);
    const [twoFactorAuth, setTwoFactorAuth] = useState<boolean>(true);
    const [loginAnomalyDetection, setLoginAnomalyDetection] = useState<boolean>(false);
    const [securityAlerts, setSecurityAlerts] = useState<boolean>(true);
    const [farmActivitySummaries, setFarmActivitySummaries] = useState<boolean>(true);
    const [backupUpdates, setBackupUpdates] = useState<boolean>(false);

    function handleSave() {
        // TODO implement saving here later on
    }

    return (
        <>
            <PageHeader header="Settings" description="Configure system controls, security, and notifications."></PageHeader>
            <AppCardWrapper
                header={{
                    icon: createElement(serverIcon),
                    title: "System controls",
                    description: "Manage server availability and access.",
                }}>
                <AppList>
                    <AppListItem
                        label="Server access"
                        description="Allow the application to accept incoming traffic"
                        right={<Toggle size="md" isSelected={serverAccess} onChange={setServerAccess} />}
                    />
                    <AppListItem
                        label="Two-factor authentication"
                        description="Require 2FA for all administrator accounts"
                        right={<Toggle size="md" isSelected={twoFactorAuth} onChange={setTwoFactorAuth} />}
                    />
                    <AppListItem
                        label="Login anomaly detection"
                        description="Flag unusual login locations and devices"
                        right={<Toggle size="md" isSelected={loginAnomalyDetection} onChange={setLoginAnomalyDetection} />}
                    />
                    <AppListItem
                        label="Security alerts"
                        description="Receive alerts for suspicious account activity"
                        right={<Toggle size="md" isSelected={securityAlerts} onChange={setSecurityAlerts} />}
                    />
                    <AppListItem
                        label="Farm activity summaries"
                        description="Weekly digest of changes across farms"
                        right={<Toggle size="md" isSelected={farmActivitySummaries} onChange={setFarmActivitySummaries} />}
                    />
                    <AppListItem
                        label="Backup updates"
                        description="Notify when backups complete or fail"
                        right={<Toggle size="md" isSelected={backupUpdates} onChange={setBackupUpdates} />}
                    />
                </AppList>

                <div className="flex justify-end border-t border-secondary px-6 py-4">
                    <Button color="secondary" onPress={handleSave}>Save changes</Button>
                </div>
            </AppCardWrapper>
        </>
    )
}