import { Camera, MapView, MarkerView } from "@maplibre/maplibre-react-native";
import { MapStyle } from "../types/GISTypes";
import { View, Text } from "react-native";
import MapPlot from "./MapPlot";

type MapComponentProps = {
    mapStyle: MapStyle,
}

export default function Map({ mapStyle }: MapComponentProps) {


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
            onPress={getCoords}
            attributionEnabled={false}
        >
            <Camera
                centerCoordinate={[xCoord, yCoord]}
                zoomLevel={zoomLvl}
            ></Camera>
            <MapPlot coordinates={[xCoord, yCoord]} title="Sample Marker!!!!"></MapPlot>
        </MapView>
    )

    function getCoords(event: any) {
        console.log("Recieved event object: ", event);
        const { geometry } = event;
        const [longitude, latitude] = geometry.coordinates;
    }
}