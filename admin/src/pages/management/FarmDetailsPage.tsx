import PageHeader from "@/components/PageHeader";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import Map, { NavigationControl } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css"; //
import { useParams } from "react-router-dom";

const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

export function FarmDetailsPage() {

    const { farmId } = useParams<{ farmId: string }>();

    return (
        <>
            <PageHeader header={`Farm: ${farmId}`} />
            <AppCardWrapper>
                <div style={{
                    width: '500px',
                    height: '500px'
                }}>
                    <Map
                        initialViewState={{ longitude: 29.2499, latitude: -1.6777, zoom: 14 }}
                        mapStyle={MAP_STYLE}
                        style={{ width: "100%", height: "100%" }}
                    >
                        <NavigationControl position="top-right" showCompass={false} />
                    </Map>
                </div>
            </AppCardWrapper>
        </>
    )
}