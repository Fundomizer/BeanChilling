import { Camera, MapView } from "@maplibre/maplibre-react-native";
import { MapStyle } from "../types/GISTypes";

type MapComponentProps = {
    mapStyle: MapStyle
}

export default function MapComponent({ mapStyle }: MapComponentProps) {


    let xCoord = 120.599;
    let yCoord = 16.402;
    let zoomLvl = 17
    const crrntMapStyle = mapStyle;

    return (
        <MapView
            style={{ flex: 1 }}
            zoomEnabled={true}
            pitchEnabled={true}
            scrollEnabled={true}
            rotateEnabled={true}
            mapStyle={crrntMapStyle.URL}
        >
            <Camera
                centerCoordinate={[xCoord, yCoord]}
                zoomLevel={zoomLvl}
            ></Camera>
        </MapView>
    )
}