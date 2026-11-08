import MapIcon from "@/assets/icons/map-icon.svg?react";
import { AppTable, type AppTableColumn } from "@/components/AppTable";
import { EmptyTable, ErrorTable, LoadingTable } from "@/components/AppTableStates";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { useFarmDetails } from "@/hooks/useFarmDetails";
import { useHarvestRecords } from "@/hooks/useHarvestRecords";
import type { HarvestRecord } from "@/types/harvestRecord";
import { ArrowLeft } from "@untitledui/icons";
import { useNavigate, useParams } from "react-router-dom";

export function FarmRecordsPage() {

    const { farmId } = useParams<{ farmId: string }>();
    const { harvestRecords: records, error, isLoading, refetch } = useHarvestRecords(farmId!);
    const { farmDetails } = useFarmDetails(farmId!)
    const navigate = useNavigate()

    const recordColumns: AppTableColumn<HarvestRecord>[] = [
        { key: "harvestId", label: "Harvest ID", render: (record) => `${record.id}` },
        { key: "yield", label: "Raw Yield", render: (record) => `${record.yield} ${record.unit}` },
        { key: "harvestDate", label: "Harvest Date", render: (record) => `${record.harvestDate}` },
        { key: "notes", label: "User Notes", render: (record) => `${record.notes}` },
    ]

    function handleBack() {
        navigate("/admin-panel/farms")
    }

    function handleViewMap() {
        navigate(`/admin-panel/farms/farm-map/${farmId}`)
    }

    return (
        <>
            <PageHeader
                header={`${farmDetails?.name ?? "unkown farm name"}`}
                description="View the farm layout and inspect individual tree records."
                right={
                    <div className="farm-details-actions">
                        <Button
                            color="primary"
                            iconLeading={<MapIcon className="stroke-[white]" />}
                            className="bg-[var(--secondary-accent-color)] hover:bg-[var(--main-accent-color)] "
                            onPress={handleViewMap}
                        >
                            View map
                        </Button>
                        <Button color="secondary" iconLeading={<ArrowLeft />}
                            onPress={handleBack}
                        >
                            Back to farms
                        </Button>
                    </div>
                }
            />

            {
                error ? (
                    <AppCardWrapper>
                        <ErrorTable
                            message={`Error loading records :(\n${error}`}
                            onPress={refetch}
                        />
                    </AppCardWrapper>
                ) : isLoading ? (
                    <AppCardWrapper>
                        <LoadingTable />
                    </AppCardWrapper>
                ) : records!.length > 0 ? (
                    <AppCardWrapper>
                        < AppTable
                            columns={recordColumns}
                            getRowKey={(record) => record.id}
                            items={records!}
                            tableLabel="harvestRecordsTable"
                        ></AppTable >
                    </AppCardWrapper>
                ) : (
                    <AppCardWrapper>
                        <EmptyTable></EmptyTable>
                    </AppCardWrapper>
                )

            }

        </>
    )
}