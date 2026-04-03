import { Button, Modal, StyleSheet, Text, TextInput, View } from "react-native";
import { SPACING } from "../../styles/theme";

type AnnotationModalProps = {
    show: boolean,
    pendingCoord: [number, number] | undefined | null,
    onSave: () => void,
    onCancel: () => void,
}


export function AnnotationModal({ show, pendingCoord, onSave, onCancel }: AnnotationModalProps) {

    return (
        <Modal
            visible={show}
            transparent={true}
        >
            <View style={container.centeredView}>
                <View style={container.modalView}>
                    {pendingCoord &&
                    <Text>
                        Create annotation at: {"\n"}
                        x: {pendingCoord[0]} {"\n"}
                        y: {pendingCoord[1]}
                    </Text>}
                    <TextInput placeholder="Annotation name"></TextInput>
                    <TextInput placeholder="Description (optional)"></TextInput>
                    <View style={container.buttonContainer}>
                        <Button title="Save" onPress={onSave}></Button>
                        <Button title="Cancel" onPress={onCancel}></Button>
                    </View>
                </View>
            </View>
        </Modal>
    )

}

const container = StyleSheet.create({
    centeredView: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalView: {
        margin: 20,
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 35,
        alignItems: 'center',
    },
    buttonContainer: {
        display: 'flex',
        flexDirection: 'row',
        gap: SPACING.container.elementSpacing
    }
})