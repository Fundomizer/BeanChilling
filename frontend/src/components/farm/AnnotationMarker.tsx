import { MarkerView } from "@maplibre/maplibre-react-native"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { TYPOGRAPHY } from "../../styles/theme"
import { CoffeeTree } from "../../types/gisTypes"

type MapAnnotProps = {
    annot: CoffeeTree
    onPress: (annot: CoffeeTree) => void;
}

/**
 * AnnotationMarker
 * 
 * Renders a styled marker on the map at the given coordinates.
 * Displays the annotation's title and optional description inside
 * a bubble with a shadow, visually anchored to the map point.
 * 
 * Props:
 * - annot: Annotation object containing coordinates, title, description, and other Annotation information
 */
export default function AnnotationMarker({ annot, onPress }: MapAnnotProps) {

    function handleOnPress() {
        // console.log(`Annotation: ${annot.title} has been pressed`);
        // console.log("Current annotation object: ", annot);
        onPress(annot)
    }

    return (
        <MarkerView
            coordinate={annot.coordinates}
        >
            <Pressable
                style={styles.markerContainer}
                onPress={handleOnPress}
            >
                <View style={styles.bubble}>
                    {/* <Text style={styles.title}>{annot.title}</Text> */}
                    {/* {annot.description?.trim() && <Text style={styles.description}>{annot.description}</Text>} */}
                </View>
                <View style={styles.pointer}></View>
            </Pressable>
        </MarkerView>
    )
}

const styles = StyleSheet.create({
    markerContainer: {
        alignItems: "center",
        justifyContent: "flex-end",
    },
    bubble: {
        backgroundColor: "white",
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 6,
        borderWidth: 1,
        flexShrink: 1,
        alignItems: "center",
        justifyContent: "center",
        // shadow for iOS
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 2 },
        // elevation for Android
        elevation: 3,
    },
    pointer: {
        width: 0,
        height: 0,
        borderLeftWidth: 8,
        borderRightWidth: 8,
        borderTopWidth: 10,
        borderLeftColor: "transparent",
        borderRightColor: "transparent",
        borderTopColor: "white",
        marginTop: -1,
    },
    title: {
        fontSize: TYPOGRAPHY.sizes.h1,
        fontWeight: "bold",
        marginBottom: 2,
        color: "#000000",
    },
    description: {
        fontSize: TYPOGRAPHY.sizes.normal,
        color: "#000000",
    },
});