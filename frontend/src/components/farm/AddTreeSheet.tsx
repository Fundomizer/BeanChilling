import React, { useState, useEffect } from 'react';
import { ActivityIndicator, View, Image, Modal, Pressable, Text } from 'react-native';
import { TextInput, Button } from 'react-native-paper';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { CoffeeTree } from '../../types/GISTypes';
import { OtherTreeDetails } from '../../screens/farm/MapScreen';
import { formatCoordinates } from '../../utils/coordinatesFormatter';
import { classifyLeaf } from '../../services/scanner/classifyLeaf';
import { ServerUnreachableError } from '../../services/apiClient';
import { takePhoto } from '../../services/photos/capturePhoto';
import { COLORS } from '../../styles/theme';
import { addTreeSheetStyles } from '../../styles/farm/addTreeSheetStyle';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';

export interface AddTreeSheetProps {
    visible: boolean;
    coordinates: [number, number] | null; // [lng, lat]
    onSave: (details: OtherTreeDetails) => void | Promise<void>;
    onCancel: () => void;
}

/**
 * Kept local rather than taken from utils/dateFormatter: the sheet shows a
 * planting date as "16 Sep 2026", and the shared helper spells the month out.
 */
function formatDate(date: Date): string {
    return date.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

// Paper takes a component for its input adornment, not an element
function LeafIcon() {
    return <MaterialDesignIcons name={'leaf' as never} size={16} color={COLORS.mutedInk} />;
}

function CalendarIcon() {
    return (
        <MaterialDesignIcons
            name={'calendar-month-outline' as never}
            size={18}
            color={COLORS.mutedInk}
        />
    );
}

export default function AddTreeSheet({
    visible,
    coordinates,
    onSave,
    onCancel,
}: AddTreeSheetProps) {
    // Keeps Save Tree above the phone's navigation bar
    const bottomSpace = useBottomSafeSpace();
    const [coffeeType, setCoffeeType] = useState<CoffeeTree["coffeeType"]>("arabica");
    const [name, setName] = useState('');
    const [datePlanted, setDatePlanted] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);

    // Thesis Figure 14: adding a tree starts with a tree photo, then a leaf
    // photo the classifier suggests a variety from, which the farmer confirms
    // or corrects (the Arabica/Robusta buttons above still do the confirming
    // -- classifying a leaf just changes which one starts selected). Tree
    // photo is optional for now (pure documentation, no processing depends on
    // it); leaf photo is required, since it's what the variety suggestion --
    // the actual "Classify variety (CNN)" use case -- depends on.
    const [treePhotoUri, setTreePhotoUri] = useState<string | null>(null);
    const [leafPhotoUri, setLeafPhotoUri] = useState<string | null>(null);
    const [classifying, setClassifying] = useState(false);
    const [suggestion, setSuggestion] = useState<{ variety: CoffeeTree['coffeeType']; confidence: number } | null>(null);
    const [classifyError, setClassifyError] = useState<string | null>(null);
    // Why the camera didn't open -- refused permission, or the picker failing
    const [photoError, setPhotoError] = useState<string | null>(null);
    // Saving uploads the photos to Dropbox first, which takes a moment -- block a second tap
    const [saving, setSaving] = useState(false);

    // Reset the form each time the sheet is opened for a new coordinate
    useEffect(() => {
        if (visible) {
            setCoffeeType('arabica');
            setName('');
            setDatePlanted(new Date());
            setTreePhotoUri(null);
            setLeafPhotoUri(null);
            setSuggestion(null);
            setClassifyError(null);
            setPhotoError(null);
        }
    }, [visible]);

    async function handleTakeTreePhoto() {
        const photo = await takePhoto();
        if (photo.status === 'failed') {
            setPhotoError(photo.reason);
            return;
        }
        if (photo.status !== 'taken') return;

        setPhotoError(null);
        setTreePhotoUri(photo.uri);
    }

    async function handleTakeLeafPhoto() {
        const photo = await takePhoto();
        if (photo.status === 'failed') {
            setPhotoError(photo.reason);
            return;
        }
        if (photo.status !== 'taken') return;

        setPhotoError(null);
        setLeafPhotoUri(photo.uri);
        setSuggestion(null);
        setClassifyError(null);
        setClassifying(true);
        try {
            const result = await classifyLeaf(photo.uri);
            setSuggestion({ variety: result.variety, confidence: result.confidence });
            setCoffeeType(result.variety);
        } catch (cause) {
            // Offline, the tree is kept on the phone and the suggestion comes
            // once it's back online, for the farmer to confirm before upload
            setClassifyError(cause instanceof ServerUnreachableError
                ? "You're offline. The variety will be suggested from this leaf once you're back online, "
                    + "and you'll confirm it before the tree uploads."
                : 'Could not classify this leaf. Pick the variety manually below.');
        } finally {
            setClassifying(false);
        }
    }

    async function handleSave() {
        setSaving(true);
        try {
            await onSave({
                coffeeType,
                name: name.trim(),
                datePlanted,
                treePhotoUri: treePhotoUri ?? undefined,
                leafPhotoUri: leafPhotoUri ?? undefined,
            });
        } finally {
            setSaving(false);
        }
    }

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onCancel}
        >
            <View style={addTreeSheetStyles.backdrop}>
                <Pressable style={addTreeSheetStyles.backdropTouchable} onPress={onCancel} />

                <View style={[addTreeSheetStyles.sheet, { paddingBottom: addTreeSheetStyles.sheet.paddingBottom + bottomSpace }]}>
                    <View style={addTreeSheetStyles.dragHandle} />

                    {/* Header */}
                    <View style={addTreeSheetStyles.headerRow}>
                        <Text style={addTreeSheetStyles.title}>Add Coffee Tree</Text>
                        <Pressable onPress={onCancel} style={addTreeSheetStyles.closeButton}>
                            <MaterialDesignIcons name={'close' as never} size={18} color={COLORS.mutedInk} />
                        </Pressable>
                    </View>

                    <View style={addTreeSheetStyles.divider} />

                    {/* Tree Photo -- required: thesis Figure 14 has adding a tree
                        start with photographing the tree itself, before the leaf
                        photo step. */}
                    <Text style={addTreeSheetStyles.label}>Tree Photo</Text>
                    <Pressable onPress={handleTakeTreePhoto} style={addTreeSheetStyles.photoBox}>
                        {treePhotoUri ? (
                            <Image source={{ uri: treePhotoUri }} style={addTreeSheetStyles.photoPreview} />
                        ) : (
                            <>
                                <MaterialDesignIcons name={'camera-outline' as never} size={20} color={COLORS.mutedInk} />
                                <Text style={addTreeSheetStyles.photoBoxLabel}>Take Photo</Text>
                            </>
                        )}
                    </Pressable>

                    {/* Leaf Photo -- required: drives the CNN variety suggestion below */}
                    <Text style={addTreeSheetStyles.label}>Leaf Photo</Text>
                    <Pressable onPress={handleTakeLeafPhoto} style={addTreeSheetStyles.photoBox}>
                        {leafPhotoUri ? (
                            <Image source={{ uri: leafPhotoUri }} style={addTreeSheetStyles.photoPreview} />
                        ) : (
                            <>
                                <MaterialDesignIcons name={'leaf' as never} size={20} color={COLORS.mutedInk} />
                                <Text style={addTreeSheetStyles.photoBoxLabel}>Take Photo</Text>
                            </>
                        )}
                    </Pressable>

                    {photoError && (
                        <Text style={addTreeSheetStyles.errorText}>{photoError}</Text>
                    )}

                    {classifying && (
                        <View style={addTreeSheetStyles.suggestionRow}>
                            <ActivityIndicator size="small" color={COLORS.mutedInk} />
                            <Text style={addTreeSheetStyles.suggestionText}>Classifying leaf...</Text>
                        </View>
                    )}
                    {suggestion && !classifying && (
                        <Text style={addTreeSheetStyles.suggestionText}>
                            Suggested: {suggestion.variety === 'arabica' ? 'Arabica' : 'Robusta'}
                            {' '}({Math.round(suggestion.confidence * 100)}% confidence) -- confirm or correct below
                        </Text>
                    )}
                    {classifyError && (
                        <Text style={addTreeSheetStyles.errorText}>{classifyError}</Text>
                    )}

                    {/* Coffee Type */}
                    <Text style={addTreeSheetStyles.label}>Coffee Type</Text>
                    <View style={addTreeSheetStyles.typeRow}>
                        <Pressable
                            onPress={() => setCoffeeType('arabica')}
                            style={[
                                addTreeSheetStyles.typeButton,
                                coffeeType === 'arabica'
                                    ? addTreeSheetStyles.typeButtonArabicaSelected
                                    : addTreeSheetStyles.typeButtonUnselected,
                            ]}
                        >
                            <Text
                                style={
                                    coffeeType === 'arabica'
                                        ? addTreeSheetStyles.typeLabelSelected
                                        : addTreeSheetStyles.typeLabelUnselected
                                }
                            >
                                Arabica
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => setCoffeeType('robusta')}
                            style={[
                                addTreeSheetStyles.typeButton,
                                coffeeType === 'robusta'
                                    ? addTreeSheetStyles.typeButtonRobustaSelected
                                    : addTreeSheetStyles.typeButtonUnselected,
                            ]}
                        >
                            <Text
                                style={
                                    coffeeType === 'robusta'
                                        ? addTreeSheetStyles.typeLabelSelected
                                        : addTreeSheetStyles.typeLabelUnselected
                                }
                            >
                                Robusta
                            </Text>
                        </Pressable>
                    </View>

                    {/*
                        Tree Name. Left hand-rolled rather than moved onto FormField:
                        that component's label is a plain string and cannot carry the
                        two-tone "Tree Name (optional)" treatment, and its input has
                        no slot for the leading leaf glyph.
                    */}
                    <Text style={addTreeSheetStyles.label}>
                        Tree Name <Text style={addTreeSheetStyles.labelOptional}>(optional)</Text>
                    </Text>
                    <TextInput
                        mode="outlined"
                        value={name}
                        onChangeText={setName}
                        placeholder={coffeeType === 'arabica' ? 'Arabica 1' : 'Robusta 1'}
                        left={<TextInput.Icon icon={LeafIcon} />}
                        style={addTreeSheetStyles.input}
                        outlineStyle={addTreeSheetStyles.inputOutline}
                    />

                    {/* Coordinates */}
                    <Text style={addTreeSheetStyles.label}>Coordinates</Text>
                    <View style={addTreeSheetStyles.coordBox}>
                        <Text style={addTreeSheetStyles.coordText}>{formatCoordinates(coordinates)}</Text>
                    </View>

                    {/* Date Planted */}
                    <Text style={addTreeSheetStyles.label}>Date Planted</Text>
                    <Pressable
                        onPress={() => setShowDatePicker(true)}
                        style={addTreeSheetStyles.dateBox}
                    >
                        <Text style={addTreeSheetStyles.dateText}>{formatDate(datePlanted)}</Text>
                        <CalendarIcon />
                    </Pressable>

                    {showDatePicker && (
                        <DateTimePicker
                            value={datePlanted}
                            mode="date"
                            display="default"
                            maximumDate={new Date()}
                            onValueChange={(_event, selectedDate) => {
                                setShowDatePicker(false);
                                setDatePlanted(selectedDate);
                            }}
                            onDismiss={() => setShowDatePicker(false)}
                        />
                    )}

                    {/* Paper's Button carries the contained fill, ripple and label
                        styling this needs; react-native's Button has none of them */}
                    <Button
                        mode="contained"
                        onPress={handleSave}
                        // Both photos are required: thesis Figure 14 describes
                        // adding a tree as starting with the tree photo, then the
                        // leaf photo (which the CNN suggestion also depends on).
                        disabled={!treePhotoUri || !leafPhotoUri || classifying || saving}
                        loading={saving}
                        style={addTreeSheetStyles.saveButton}
                        contentStyle={addTreeSheetStyles.saveButtonContent}
                        labelStyle={addTreeSheetStyles.saveButtonLabel}
                    >
                        Save Tree
                    </Button>
                </View>
            </View>
        </Modal>
    );
}
