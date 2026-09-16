import React, { useState, useEffect } from 'react';
import { View, Modal, Pressable, Text } from 'react-native';
import { TextInput, Button } from 'react-native-paper';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { CoffeeTree } from '../../types/GISTypes';
import { OtherTreeDetails } from '../../screens/farm/MapScreen';
import { formatCoordinates } from '../../utils/coordinatesFormatter';
import { COLORS } from '../../styles/theme';
import { addTreeSheetStyles } from '../../styles/farm/addTreeSheetStyle';

export interface AddTreeSheetProps {
    visible: boolean;
    coordinates: [number, number] | null; // [lng, lat]
    onSave: (details: OtherTreeDetails) => void;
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
    const [coffeeType, setCoffeeType] = useState<CoffeeTree["coffeeType"]>("arabica");
    const [name, setName] = useState('');
    const [datePlanted, setDatePlanted] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);

    // Reset the form each time the sheet is opened for a new coordinate
    useEffect(() => {
        if (visible) {
            setCoffeeType('arabica');
            setName('');
            setDatePlanted(new Date());
        }
    }, [visible]);

    function handleSave() {
        onSave({
            coffeeType,
            name: name.trim(),
            datePlanted,
        });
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

                <View style={addTreeSheetStyles.sheet}>
                    <View style={addTreeSheetStyles.dragHandle} />

                    {/* Header */}
                    <View style={addTreeSheetStyles.headerRow}>
                        <Text style={addTreeSheetStyles.title}>Add Coffee Tree</Text>
                        <Pressable onPress={onCancel} style={addTreeSheetStyles.closeButton}>
                            <MaterialDesignIcons name={'close' as never} size={18} color={COLORS.mutedInk} />
                        </Pressable>
                    </View>

                    <View style={addTreeSheetStyles.divider} />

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
                            onChange={(_event, selectedDate) => {
                                setShowDatePicker(false);
                                if (selectedDate) setDatePlanted(selectedDate);
                            }}
                        />
                    )}

                    {/* Paper's Button carries the contained fill, ripple and label
                        styling this needs; react-native's Button has none of them */}
                    <Button
                        mode="contained"
                        onPress={handleSave}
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
