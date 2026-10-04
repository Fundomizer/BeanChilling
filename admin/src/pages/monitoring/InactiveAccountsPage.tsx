import PageHeader from "@/components/PageHeader";
import { Button } from "react-aria-components";

export default function InactiveAccountsPage() {
    return (
        <>
            <PageHeader header="Inactive Accounts" description="Re-engage or suspend accounts with extended inactivity." right={<Button>Refresh</Button>}></PageHeader>
        </>
    )
}