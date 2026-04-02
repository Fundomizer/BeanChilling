import { Camera, MapView, MarkerView } from "@maplibre/maplibre-react-native";
import { Annotation, MapStyle } from "../../types/GISTypes";
import { View, Text } from "react-native";
import AnnotationMarker from "./AnnotationMarker";

type MapComponentProps = {
    mapStyle: MapStyle,
    annotations?: Annotation[]
}

export default function Map({ mapStyle, annotations }: MapComponentProps) {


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

            {annotations && annotations.map((annot, index) => {
                return (
                    <AnnotationMarker plot={annot} key={index}></AnnotationMarker>
                )
            })}

        </MapView>
    )

    function getCoords(event: any) {
        console.log("Recieved event object: ", event);
        const { geometry } = event;
        const [longitude, latitude] = geometry.coordinates;
    }
}