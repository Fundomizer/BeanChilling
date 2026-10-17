import MapIcon from "@/assets/icons/map-icon.svg?react";
import { AppTable, type AppTableColumn } from "@/components/AppTable";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { useFarms } from "@/hooks/useFarms";
import type { Farm } from "@/types/farms";

export default function FarmsPage() {

    const handleActionsClick = () => {
        console.log("Action for the map has been clicked")
    }

    const farmColumns: AppTableColumn<Farm>[] = [
        { key: "farmName", label: "Farm", render: (farm) => `${farm.name}` },
        { key: "ownerName", label: "Owner", render: (farm) => `${farm.ownerName}` },
        { key: "size", label: "Size", render: (farm) => `${farm.size}` },
        {
            key: "actions", label: "", render: (farm) => {
                return <Button color="secondary" onClick={handleActionsClick} iconLeading={<MapIcon />}>View Map</Button>
            }
        },
    ]

    const { farms, isLoading, error, refetch } = useFarms();

    return (
        <div>
            <PageHeader
                header="Farms"
                description="Browse registered farms and open a record for full details."
            >
            </PageHeader>
            {
                error ? (
                    <AppCardWrapper>
                        <p role="alert">{error}</p>
                        <Button onPress={refetch}>Try again</Button>
                    </AppCardWrapper>
                ) : isLoading ? (
                    <AppCardWrapper className="px-2 py-2">
                        <p>Loading users...</p>
                    </AppCardWrapper>
                ) : (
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
                )
            }
        </div >
    )
}