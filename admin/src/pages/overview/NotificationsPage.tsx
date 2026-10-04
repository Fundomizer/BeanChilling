import PageHeader from "@/components/PageHeader";
import { Button } from "react-aria-components";

export default function NotificationsPage() {
    return (
        <>
            <PageHeader header="Notifications" description="Stay on top of security, user, farm, and server updates." right={<Button>Mark All As Read</Button>}></PageHeader>
        </>
    )
}