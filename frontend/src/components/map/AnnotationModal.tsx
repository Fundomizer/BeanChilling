import { Button, Modal, StyleSheet, Text, TextInput, View } from "react-native";
import { SPACING } from "../../styles/theme";
import { useState } from "react";

type AnnotationModalProps = {
    show: boolean,
    pendingCoord: [number, number] | undefined | null,
    onSave: (title: string, desc: string) => void,
    onCancel: () => void,
}

export function AnnotationModal({ show, pendingCoord, onSave, onCancel }: AnnotationModalProps) {

    const [title, setTitle] = useState<string>('')
    const [desc, setDesc] = useState<string>('')

    function handleSave() {
        onSave(title, desc)
        clearInputs()
    }

    function handelCancel() {
        onCancel()
        clearInputs()
    }

    function clearInputs() {
        setTitle('')
        setDesc('')
    }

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
                    <TextInput placeholder="Annotation name" value={title} onChangeText={setTitle}></TextInput>
                    <TextInput placeholder="Description (optional)" value={desc} onChangeText={setDesc}></TextInput>
                    <View style={container.buttonContainer}>
                        <Button title="Save" onPress={handleSave}></Button>
                    <Button title="Cancel" onPress={handelCancel}></Button>
                </View>
            </View>
        </View>
        </Modal >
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