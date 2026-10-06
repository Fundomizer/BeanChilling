import { AppNotificationList, AppNotificationListItem } from "@/components/AppNotificationList";
import PageHeader from "@/components/PageHeader";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { sampleNotifications } from "@/services/sampleData";
import type { Notification } from "@/types/notification";
import { useState } from "react";
import { Button } from "react-aria-components";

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
                right={<Button>Mark All As Read</Button>}>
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