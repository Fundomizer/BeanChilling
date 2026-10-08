import { AppTable, type AppTableColumn } from "@/components/AppTable";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { sampleFarms } from "@/services/sampleData";
import type { Farm } from "@/types/farms";
import { Map01 } from "@untitledui/icons";
import { useState } from "react";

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
                return <Button color="secondary" onClick={handleActionsClick}><Map01></Map01></Button>
            }
        },
    ]

    const [farms, setFarms] = useState(sampleFarms)

    return (
        <div>
            <PageHeader header="Farms" description="Browse registered farms and open a record for full details."></PageHeader>
            <AppCardWrapper>
                <AppTable
                    tableLabel="Farms"
                    columns={farmColumns}
                    items={farms}
                    getRowKey={(f) => f.id}
                    searchKeys={["name", "ownerName"]}
                    searchPlaceholder="Search farms..."
                />
            </AppCardWrapper>
        </div>
    )
}