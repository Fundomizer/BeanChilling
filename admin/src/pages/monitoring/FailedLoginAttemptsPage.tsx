import PageHeader from "@/components/PageHeader";
import { Button } from "react-aria-components";

export default function FailedLoginAttemptsPage() {
    return (
        <>
            <PageHeader header="Failed Login Attempts" description="Review failed authentication attempts and secure accounts." right={<Button>Refresh</Button>}></PageHeader>
        </>
    )
}