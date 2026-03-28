import { Camera, MapView } from "@maplibre/maplibre-react-native";
import { MAPTILER_VECTOR_MAP_KEY } from "../utils/LoadEnv";

export default function MapComponent() {

    console.log("Current key is: ", MAPTILER_VECTOR_MAP_KEY);

    return (
        <MapView
            style={{ flex: 1 }}
            zoomEnabled={true}
            pitchEnabled={true}
            scrollEnabled={true}
            rotateEnabled={true}
            mapStyle={`https://api.maptiler.com/maps/base-v4/style.json?key=${MAPTILER_VECTOR_MAP_KEY}`}
        >
            <Camera
                centerCoordinate={[120.599, 16.402]}
                zoomLevel={13}
            ></Camera>
        </MapView> // Need to fix this up later on
    )
}