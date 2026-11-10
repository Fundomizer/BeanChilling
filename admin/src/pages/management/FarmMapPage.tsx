import DatabaseIcon from "@/assets/icons/database-icon.svg?react";
import { AppMap } from "@/components/AppMap";
import { ErrorTable, LoadingTable } from "@/components/AppTableStates";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { useCoffeeTrees } from "@/hooks/useCoffeeTrees";
import { useFarmDetails } from "@/hooks/useFarmDetails";
import "@/styles/pages/farm-details.css";
import type { CoffeeTree } from "@/types/farms";
import { ArrowLeft } from "@untitledui/icons";
import "maplibre-gl/dist/maplibre-gl.css";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import TreeIcon from "@/assets/icons/tree-icon.svg?react"
import LeafIcon from "@/assets/icons/leaf-icon.svg?react"

const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

export function FarmMapPage() {
    const { farmId } = useParams<{ farmId: string }>();
    const navigate = useNavigate();
    // TODO: fetch the farm by farmId with a hook, and render LoadingTable / ErrorTable.

    const { error, farmDetails, isLoading, refetch } = useFarmDetails(farmId!)
    const { error: treesErr, isLoading: treesLoading, trees, refetch: treeRefecth } = useCoffeeTrees(farmId!)
    const [selectedTreeId, setSelectedTreeId] = useState<CoffeeTree["id"] | null>(null);
    const selectedTree = trees.find((t) => t.id === selectedTreeId) ?? null;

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
        error ? (
            <ErrorTable
                message={`Error loading page :(\n${error}`}
                onPress={refetch}
            ></ErrorTable>
        ) : isLoading ? (
            <LoadingTable></LoadingTable>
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
                        className="flex min-h-0 flex-1 flex-col overflow-hidden"
                        data-farm-id={farmDetails.id}
                        header={{
                            title: farmDetails.name,
                            description: `${farmDetails.address} · ${farmDetails.treeCount.toLocaleString()} trees`,
                        }}
                    >
                        <div className="farm-details-body">
                            <div className="farm-map-panel">
                                <AppMap
                                    mapProps={{
                                        initialViewState: {
                                            longitude: Number(farmDetails.coords[0]),
                                            latitude: Number(farmDetails.coords[1]),
                                            zoom: 16
                                        },
                                        mapStyle: MAP_STYLE,
                                        style: { width: "100%", height: "100%" },
                                    }}
                                    navigationControlProps={{ position: "top-right", showCompass: true }}
                                    trees={trees}
                                    boundary={farmDetails.bounds}
                                    selectedTreeId={selectedTreeId}
                                    onSelectTree={(tree) => setSelectedTreeId(tree?.id ?? null)}
                                />
                            </div>
                            <aside className="tree-detail-panel" aria-label="Tree details">
                                {selectedTree ? (
                                    <>
                                        <h3 className="tree-detail-title">{selectedTree.displayId ?? `Tree ${selectedTree.treeNumber}`}</h3>
                                        <div className="tree-photo">
                                            {selectedTree.treeImagePath ? (
                                                <img src={selectedTree.treeImagePath} alt={`Tree ${selectedTree.id}`} />
                                            ) : (
                                                <TreeIcon className="tree-photo-icon" />
                                            )}
                                        </div>
                                        <h4 className="tree-detail-title">Leaf Photo</h4>
                                        <div className="tree-photo">
                                            {selectedTree.leafImagePath ? (
                                                <img src={selectedTree.leafImagePath} alt={`leaf photo`} />
                                            ) : (
                                                <LeafIcon className="tree-photo-icon" />
                                            )}
                                        </div>

                                        <dl className="tree-detail-list">
                                            <div className="tree-detail-row">
                                                <dt>Coffee Type</dt>
                                                <dd className="tree-detail-variety">
                                                    {selectedTree.type}
                                                </dd>
                                            </div>
                                            <div className="tree-detail-row">
                                                <dt>Age</dt>
                                                <dd>{selectedTree.age ?? "undefined"}</dd>
                                            </div>
                                            <div className="tree-detail-row">
                                                <dt>Planted</dt>
                                                <dd>{selectedTree.datePlanted}</dd>
                                            </div>
                                            <div className="tree-detail-row">
                                                <dt>Documented</dt>
                                                <dd>{selectedTree.dateDocumented ?? "—"}</dd>
                                            </div>
                                            <div className="tree-detail-row">
                                                <dt>Leaf Attributes</dt>
                                                {selectedTree.leafAttributes?.length ? (
                                                    selectedTree.leafAttributes.map((attribute) => (
                                                        <dd key={attribute}>
                                                            {attribute.replaceAll("_", " ")}
                                                        </dd>
                                                    ))
                                                ) : (
                                                    <dd className="tree-detail-empty">No attributes recorded</dd>
                                                )}
                                            </div>
                                            {selectedTree.address && (
                                                <div className="tree-detail-row">
                                                    <dt>Address</dt>
                                                    <dd>{selectedTree.address}</dd>
                                                </div>
                                            )}
                                            {selectedTree.notes && (
                                                <div className="tree-detail-row">
                                                    <dt>Notes</dt>
                                                    <dd>{selectedTree.notes}</dd>
                                                </div>
                                            )}
                                            <div className="tree-detail-row">
                                                <dt>QR code</dt>
                                                {/* TODO implement this properly */}
                                                <dd>
                                                    <button type="button" className="tree-qr-link" onClick={handleViewQrCode}>
                                                        {selectedTree.qrCode ?? "No QR code"}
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
