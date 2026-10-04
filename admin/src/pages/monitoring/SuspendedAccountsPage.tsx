import PageHeader from "@/components/PageHeader";
import { Button } from "react-aria-components";

export default function SuspendedUsersPage() {
    return (
        <>
            <PageHeader header="Suspended Accounts" description="Review suspended accounts and restore access when appropriate." right={<Button>Refresh</Button>}></PageHeader>
        </>
    )
}