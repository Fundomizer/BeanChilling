import PageHeader from "@/components/PageHeader";
import { useParams } from "react-router-dom";

export function FarmDetailsPage() {

    const { farmId } = useParams<{ farmId: string }>();

    return (
        <>
            <PageHeader header={`Farm: ${farmId}`} />
        </>
    )
}