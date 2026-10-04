import PageHeader from "@/components/PageHeader";
import { Button } from "react-aria-components";

export default function ServerErrosPage() {
    return (
        <>
            <PageHeader header="Server Errors" description="Monitor and investigate application and infrastructure errors." right={<Button>Refresh</Button>}></PageHeader>
        </>
    )
}