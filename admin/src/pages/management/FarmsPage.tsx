import { AppTable, type AppTableColumn } from "@/components/AppTable";
import PageHeader from "@/components/PageHeader";
import { sampleFarms } from "@/services/sampleData";
import type { farm } from "@/types/farms";
import { Map01 } from "@untitledui/icons";
import { useState } from "react";
import { Button } from "react-aria-components";

export default function FarmsPage() {

    const handleActionsClick = () => {
        console.log("Action for the map has been clicked")
    }

    const farmColumns: AppTableColumn<farm>[] = [
        { key: "farmName", label: "Farm", render: (farm) => `${farm.name}` },
        { key: "ownerName", label: "Owner", render: (farm) => `${farm.ownderName}` },
        { key: "size", label: "Size", render: (farm) => `${farm.size}` },
        {
            key: "actions", label: "", render: (farm) => {
                return <Button onClick={handleActionsClick}><Map01></Map01></Button>
            }
        },
    ]

    const [farms, setFarms] = useState(sampleFarms)

    return (
        <div>
            <PageHeader header="Manage users" description="Add, edit, and manage access across your organization." right={<Button>Add User</Button>}></PageHeader>
            <AppTable tableLabel="farmsTable" columns={farmColumns} getRowKey={(farm) => farm.id} items={farms} />
        </div>
    )
}