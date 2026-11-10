import { EmptyTable, ErrorTable, LoadingTable } from "@/components/AppTableStates";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { getApiBase } from "@/services/server_address_services";
import { getFarmTrees } from "@/services/farms_services";
import type { FarmTreesDto, TreeProfileDto } from "@/types/farms";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

/**
 * Every tree profile on one farm, read-only (paper Table 8 and Objective 6:
 * the administrator views all farms and all tree profiles without
 * restriction). Opened from "View trees" on the Farms page.
 */
export default function FarmTreesPage() {
    const { farmId } = useParams();
    const navigate = useNavigate();
    const [data, setData] = useState<FarmTreesDto | null>(null);
    const [apiBase, setApiBase] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false;
        Promise.all([getFarmTrees(farmId ?? ""), getApiBase()])
            .then(([result, base]) => {
                if (cancelled) return;
                setData(result);
                setApiBase(base);
            })
            .catch((err) => {
                if (!cancelled) setError(`Error Loading: ${err}`);
            });
        return () => {
            cancelled = true;
        };
    }, [farmId, reloadKey]);

    const refetch = useCallback(() => {
        setData(null);
        setError(null);
        setReloadKey((k) => k + 1);
    }, []);

    return (
        <>
            <PageHeader
                header={data ? data.farm.name : "Farm trees"}
                description={
                    data
                        ? `${data.farm.code ?? "No code"} · ${data.farm.owner ?? "No owner"} · ${data.trees.length} ${data.trees.length === 1 ? "tree" : "trees"}`
                        : "Every tree profile documented on this farm."
                }
                right={<Button color="secondary" onClick={() => navigate("/admin-panel/farms")}>Back to farms</Button>}
            />
            {error ? (
                <AppCardWrapper>
                    <ErrorTable message={error} onPress={refetch} />
                </AppCardWrapper>
            ) : !data ? (
                <AppCardWrapper>
                    <LoadingTable />
                </AppCardWrapper>
            ) : data.trees.length === 0 ? (
                <AppCardWrapper>
                    <EmptyTable />
                </AppCardWrapper>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {data.trees.map((tree) => (
                        <TreeProfileCard key={tree.id} tree={tree} apiBase={apiBase} />
                    ))}
                </div>
            )}
        </>
    );
}

function TreeProfileCard({ tree, apiBase }: { tree: TreeProfileDto; apiBase: string }) {
    const [lng, lat] = tree.coordinates;
    const variety = tree.coffeeType === "arabica" ? "Arabica" : "Robusta";
    const title = tree.displayId ?? `Tree ${tree.id}`;

    return (
        <AppCardWrapper header={{ title, description: tree.name ? `${tree.name} · ${variety}` : variety }}>
            <div className="grid grid-cols-2 gap-2 px-6 pt-4">
                <Photo label="Tree photo" url={tree.treePhotoUrl} apiBase={apiBase} />
                <Photo label="Leaf photo" url={tree.leafPhotoUrl} apiBase={apiBase} />
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 px-6 py-4 text-sm">
                <Fact label="Variety" value={variety} />
                <Fact label="GPS" value={lat != null && lng != null ? `${lat.toFixed(6)}, ${lng.toFixed(6)}` : "—"} />
                <Fact label="Date documented" value={tree.dateDocumented ?? "—"} />
                <Fact label="Date planted" value={tree.datePlanted ?? "—"} />
                <Fact label="QR code" value={tree.qrCode} />
                {tree.address && <Fact label="Address" value={tree.address} />}
                {tree.leafAttributes.length > 0 && <Fact label="Leaf attributes" value={tree.leafAttributes.join(", ")} />}
                {tree.notes && <Fact label="Notes" value={tree.notes} />}
            </dl>
        </AppCardWrapper>
    );
}

function Fact({ label, value }: { label: string; value: string }) {
    return (
        <>
            <dt className="text-tertiary">{label}</dt>
            <dd className="text-primary break-words">{value}</dd>
        </>
    );
}

function Photo({ label, url, apiBase }: { label: string; url: string | null; apiBase: string }) {
    if (!url) {
        return (
            <div className="flex aspect-square items-center justify-center rounded-lg bg-secondary text-xs text-tertiary">
                No {label.toLowerCase()}
            </div>
        );
    }
    return (
        <a href={`${apiBase}${url}`} target="_blank" rel="noreferrer" title={`Open ${label.toLowerCase()}`}>
            <img src={`${apiBase}${url}`} alt={label} loading="lazy" className="aspect-square w-full rounded-lg bg-secondary object-cover" />
        </a>
    );
}
