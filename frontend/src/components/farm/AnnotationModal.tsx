import { useEffect, useState } from "react";
import { Button, Modal, StyleSheet, Text, TextInput, View } from "react-native";
import { SPACING } from "../../styles/theme";
import { Annotation } from "../../types/gisTypes";

type AnnotationModalProps = {
    visible: boolean,
    pendingCoord: [number, number] | undefined | null,
    readOnly?: boolean,
    annotation: Annotation | undefined,
    onSave: (title: string, desc: string | undefined) => void,
    onCancel: () => void,
}

/**
 * AnnotationModal
 * 
 * A modal dialog for creating a new map annotation.
 * Displays the coordinates where the annotation will be placed,
 * and provides input fields for title and optional description.
 * 
 * Props:
 * - visible: controls visibility of the modal
 * - pendingCoord: coordinates where the annotation will be created
 * - onSave: callback when user saves with title/description and other inputs
 * - onCancel: callback when user cancels the modal
 * - readOnly: defines if the modal is 'read only'. Default value is false
 */
export function AnnotationModal({ visible, pendingCoord, readOnly = false, annotation, onSave, onCancel }: AnnotationModalProps) {

    // TODO find a better way to track the state of these properties
    // because for sure if we just use 'useState' there will be a lot of useState's
    const [title, setTitle] = useState<string>('')
    const [desc, setDesc] = useState<string>('')

    useEffect(() => {
        if (visible) {
            setTitle(annotation?.title || '')
            setDesc(annotation?.description || '')
        } else {
            clearInputs()
        }
    }, [annotation, visible])

    function handleSave() {
        onSave(title!, desc)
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
            visible={visible}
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
                    <TextInput // TODO add a way to make this a required field so that it won't be empty
                        placeholder="Annotation name"
                        value={title}
                        onChangeText={setTitle}
                        readOnly={readOnly}
                    ></TextInput>
                    <TextInput
                        placeholder="Description (optional)"
                        value={desc}
                        onChangeText={setDesc}
                        readOnly={readOnly}
                    ></TextInput>
                    <View style={container.buttonContainer}>
                        {/* TODO make it so that the buttons will be invisible if its read only, and have a different button if its readonly*/}
                        <Button title="Save" onPress={handleSave} disabled={readOnly}></Button>
                        <Button title={readOnly ? "Exit" : "Cancel"} onPress={handelCancel}></Button>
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