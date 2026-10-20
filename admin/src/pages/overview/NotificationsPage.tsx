import { AppNotificationList } from "@/components/AppNotificationList";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { sampleNotifications } from "@/services/sampleData";
import type { Notification } from "@/types/notification";
import { useState } from "react";

export default function NotificationsPage() {

    const [notifications, setNotifications] = useState<Notification[]>(sampleNotifications);

    function handleOpenMenu(id: string) {
        console.log("Notification ID: ", id)
    }

    return (
        <>
            <PageHeader
                header="Notifications"
                description="Stay on top of security, user, farm, and server updates."
                right={<Button color="secondary">Mark All As Read</Button>}>
            </PageHeader>
            <AppCardWrapper>
                <AppNotificationList
                    items={notifications}
                    onItemMenuClick={(notif) => handleOpenMenu(notif.id)}
                />
            </AppCardWrapper>
        </>
    )
}