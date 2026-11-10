import MapIcon from "@/assets/icons/map-icon.svg?react";
import { AppTable, type AppTableColumn } from "@/components/AppTable";
import { EmptyTable, ErrorTable, LoadingTable } from "@/components/AppTableStates";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { useFarms } from "@/hooks/useFarms";
import type { Farm } from "@/types/farms";
import { useNavigate } from "react-router-dom";

export default function FarmsPage() {

    const navigate = useNavigate();

    const farmColumns: AppTableColumn<Farm>[] = [
        { key: "farmName", label: "Farm", render: (farm) => `${farm.name}` },
        { key: "ownerName", label: "Owner", render: (farm) => `${farm.ownerName}` },
        { key: "trees", label: "Trees", render: (farm) => `${farm.treeCount ?? 0}` },
        {
            // Opens every tree profile on the farm (paper Table 8).
            key: "actions", label: "", render: (farm) => {
                return <Button color="secondary" onClick={() => navigate(`/admin-panel/farms/${farm.id}`)} iconLeading={<MapIcon />}>View trees</Button>
            }
        },
    ]

    const { farms, isLoading, error, refetch } = useFarms();

    return (
        <>
            <PageHeader
                header="Farms"
                description="Browse registered farms and open a record for full details."
            >
            </PageHeader>
            {
                error ? (
                    <AppCardWrapper>
                        <ErrorTable message={error} onPress={refetch}></ErrorTable>
                    </AppCardWrapper>
                ) : isLoading ? (
                    <AppCardWrapper>
                        <LoadingTable></LoadingTable>
                    </AppCardWrapper>
                ) : farms.length > 0 ? (
                    <AppCardWrapper>
                        <AppTable
                            tableLabel="Farms"
                            columns={farmColumns}
                            items={farms}
                            getRowKey={(f) => f.id}
                            searchKeys={["name", "ownerName"]}
                            searchPlaceholder="Search farms..."
                        />
                    </AppCardWrapper >
                ) : (
                    <AppCardWrapper>
                        <EmptyTable></EmptyTable>
                    </AppCardWrapper>
                )
            }
        </>
    )
}