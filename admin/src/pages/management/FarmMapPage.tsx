import DatabaseIcon from "@/assets/icons/database-icon.svg?react";
import LeafIcon from "@/assets/logo.svg?react";
import { ErrorTable, LoadingTable } from "@/components/AppTableStates";
import PageHeader from "@/components/PageHeader";
import { Badge } from "@/components/untitled-ui/base/badges/badges";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { useFarmDetails } from "@/hooks/useFarmDetails";
import "@/styles/pages/farm-details.css";
import { ArrowLeft } from "@untitledui/icons";
import "maplibre-gl/dist/maplibre-gl.css";
import { useState } from "react";
import Map, { NavigationControl } from "react-map-gl/maplibre";
import { useNavigate, useParams } from "react-router-dom";


const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

// TODO: move these types to @/types once the real API shape is settled.
interface FarmSummary {
    name: string;
    location: string;
    treeCount: number;
    areaHa: number;
}

interface TreeDetail {
    code: string;
    health: "Healthy" | "Attention";
    coffeeType: string;
    variety: string;
    age: string;
    datePlanted: string;
    qrCode: string;
    photoUrl: string | null;
}

// TODO: replace both placeholders with API data (farm + its trees).
const PLACEHOLDER_FARM: FarmSummary = {
    name: "Kivu Highlands",
    location: "Rubavu, Rwanda",
    treeCount: 12840,
    areaHa: 18.4,
};

const PLACEHOLDER_TREE: TreeDetail = {
    code: "KH-0003",
    health: "Healthy",
    coffeeType: "Arabica",
    variety: "Bourbon",
    age: "4 years",
    datePlanted: "14 Mar 2021",
    qrCode: "KH-1044",
    photoUrl: null,
};

export function FarmMapPage() {
    const { farmId } = useParams<{ farmId: string }>();
    const navigate = useNavigate();
    // TODO: fetch the farm by farmId with a hook, and render LoadingTable / ErrorTable.
    const farm = PLACEHOLDER_FARM;

    const { error, farmDetails, isLoading, refetch } = useFarmDetails(farmId!)

    // TODO: add the setter once map pins exist (clicking a pin selects its tree).
    const [selectedTree] = useState<TreeDetail | null>(PLACEHOLDER_TREE);

    function handleViewRecords() {
        navigate(`/admin-panel/farms/farm-records/${farmId}`)
    }

    function handleBackToFarms() {
        navigate("/admin-panel/farms")
    }

    function handleViewQrCode() {
        // TODO: show the selected tree's QR code (modal or new tab).
    }

    return (
        isLoading ? (
            <LoadingTable></LoadingTable>
        ) : error ? (
            <ErrorTable
                message={`Error loading page :(\n${error}`}
                onPress={refetch}
            ></ErrorTable>
        ) :
            farmDetails && (
                <>
                    <PageHeader
                        header={farmDetails.name}
                        description="View the farm layout and inspect individual tree records."
                        right={
                            <div className="farm-details-actions">
                                <Button
                                    color="primary"
                                    iconLeading={<DatabaseIcon className="stroke-[white]" />}
                                    className="bg-[var(--secondary-accent-color)] hover:bg-[var(--main-accent-color)]"
                                    onPress={handleViewRecords}
                                >
                                    View full record
                                </Button>
                                <Button color="secondary" iconLeading={ArrowLeft} onPress={handleBackToFarms}>
                                    Back to farms
                                </Button>
                            </div>
                        }
                    />

                    <AppCardWrapper
                        data-farm-id={farmDetails.id}
                        header={{
                            title: farmDetails.name,
                            description: `${farmDetails.address} · ${farmDetails.treeCount.toLocaleString()} trees`,
                        }}
                    >
                        <div className="farm-details-body">
                            <div className="farm-map-panel">
                                <Map
                                    initialViewState={{ longitude: 29.2499, latitude: -1.6777, zoom: 14 }}
                                    mapStyle={MAP_STYLE}
                                    style={{ width: "100%", height: "100%" }}
                                >
                                    <NavigationControl position="top-right" showCompass={false} />
                                </Map>
                            </div>

                            <aside className="tree-detail-panel" aria-label="Tree details">
                                {selectedTree ? (
                                    <>
                                        <div className="tree-photo">
                                            {selectedTree.photoUrl ? (
                                                <img src={selectedTree.photoUrl} alt={`Tree ${selectedTree.code}`} />
                                            ) : (
                                                <LeafIcon className="tree-photo-icon" />
                                            )}
                                        </div>

                                        <div>
                                            <Badge color={selectedTree.health === "Healthy" ? "success" : "warning"}>
                                                {selectedTree.health}
                                            </Badge>
                                        </div>

                                        <h3 className="tree-detail-title">Tree {selectedTree.code}</h3>
                                        <p className="tree-detail-variety">
                                            {selectedTree.coffeeType} · {selectedTree.variety} variety
                                        </p>

                                        <dl className="tree-detail-list">
                                            <div className="tree-detail-row">
                                                <dt>Age</dt>
                                                <dd>{selectedTree.age}</dd>
                                            </div>
                                            <div className="tree-detail-row">
                                                <dt>Planted</dt>
                                                <dd>{selectedTree.datePlanted}</dd>
                                            </div>
                                            <div className="tree-detail-row">
                                                <dt>QR code</dt>
                                                <dd>
                                                    <button type="button" className="tree-qr-link" onClick={handleViewQrCode}>
                                                        {selectedTree.qrCode}
                                                    </button>
                                                </dd>
                                            </div>
                                        </dl>
                                    </>
                                ) : (
                                    <div className="tree-detail-empty">
                                        <p className="tree-detail-empty-title">No tree selected</p>
                                        <p>Click a pin on the map to see its record.</p>
                                    </div>
                                )}
                            </aside>
                        </div>
                    </AppCardWrapper>
                </>
            )
    );
}
