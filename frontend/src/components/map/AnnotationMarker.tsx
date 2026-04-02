import { MarkerView } from "@maplibre/maplibre-react-native"
import { Image, View, Text } from "react-native"
import { TYPOGRAPHY } from "../../styles/theme"
import { Annotation } from "../../types/GISTypes"

type MapPlotProps = {
    plot: Annotation
}

export default function AnnotationMarker({ plot }: MapPlotProps) {
    return (
        <MarkerView coordinate={plot.coordinates}>
            <View>
                <Text style={typography.title}>{plot.title}</Text>
                {plot.description?.trim() && <Text style={typography.description}>{plot.description}</Text>}
            </View>
        </MarkerView>
    )
}

const typography = {
    title: {
        fontSize: TYPOGRAPHY.sizes.h1
    },
    description: {
        fontSize: TYPOGRAPHY.sizes.normal
    }
}