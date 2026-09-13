import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar, Leaf, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';

export type CoffeeType = 'arabica' | 'robusta';

export interface NewTreeDetails {
    coffeeType: CoffeeType;
    name?: string;
    datePlanted: Date;
}

export interface AddTreeSheetProps {
    visible: boolean;
    coordinates: [number, number] | null; // [lng, lat]
    onSave: (details: NewTreeDetails) => void;
    onCancel: () => void;
}

function formatCoordinates(coordinates: [number, number] | null): string {
    if (!coordinates) return '—';
    const [lng, lat] = coordinates;
    const latDir = lat >= 0 ? 'N' : 'S';
    const lngDir = lng >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(4)}°${latDir} ${Math.abs(lng).toFixed(4)}°${lngDir}`;
}

function formatDate(date: Date): string {
    return date.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function LeafIcon() {
    return <Leaf size={16} color={iconColors.muted} />;
}

function CalendarIcon() {
    return <Calendar size={18} color={iconColors.muted} />;
}

export default function AddTreeSheet({
    visible,
    coordinates,
    onSave,
    onCancel,
}: AddTreeSheetProps) {
    const [coffeeType, setCoffeeType] = useState<CoffeeType>('arabica');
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
            name: name.trim() || undefined,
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
            <View style={styles.backdrop}>
                <Pressable style={styles.backdropTouchable} onPress={onCancel} />

                <View style={styles.sheet}>
                    <View style={styles.dragHandle} />

                    {/* Header */}
                    <View style={styles.headerRow}>
                        <Text style={styles.title}>Add Coffee Tree</Text>
                        <Pressable onPress={onCancel} style={styles.closeButton}>
                            <X size={18} color={iconColors.muted} />
                        </Pressable>
                    </View>

                    <View style={styles.divider} />

                    {/* Coffee Type */}
                    <Text style={styles.label}>Coffee Type</Text>
                    <View style={styles.typeRow}>
                        <Pressable
                            onPress={() => setCoffeeType('arabica')}
                            style={[
                                styles.typeButton,
                                coffeeType === 'arabica'
                                    ? styles.typeButtonArabicaSelected
                                    : styles.typeButtonUnselected,
                            ]}
                        >
                            <Text
                                style={
                                    coffeeType === 'arabica'
                                        ? styles.typeLabelSelected
                                        : styles.typeLabelUnselected
                                }
                            >
                                Arabica
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => setCoffeeType('robusta')}
                            style={[
                                styles.typeButton,
                                coffeeType === 'robusta'
                                    ? styles.typeButtonRobustaSelected
                                    : styles.typeButtonUnselected,
                            ]}
                        >
                            <Text
                                style={
                                    coffeeType === 'robusta'
                                        ? styles.typeLabelSelected
                                        : styles.typeLabelUnselected
                                }
                            >
                                Robusta
                            </Text>
                        </Pressable>
                    </View>

                    {/* Tree Name */}
                    <Text style={styles.label}>
                        Tree Name <Text style={styles.labelOptional}>(optional)</Text>
                    </Text>
                    <TextInput
                        mode="outlined"
                        value={name}
                        onChangeText={setName}
                        placeholder={coffeeType === 'arabica' ? 'Arabica 1' : 'Robusta 1'}
                        left={<TextInput.Icon icon={LeafIcon} />}
                        style={styles.input}
                        outlineStyle={styles.inputOutline}
                    />

                    {/* Coordinates */}
                    <Text style={styles.label}>Coordinates</Text>
                    <View style={styles.coordBox}>
                        <Text style={styles.coordText}>{formatCoordinates(coordinates)}</Text>
                    </View>

                    {/* Date Planted */}
                    <Text style={styles.label}>Date Planted</Text>
                    <Pressable
                        onPress={() => setShowDatePicker(true)}
                        style={styles.dateBox}
                    >
                        <Text style={styles.dateText}>{formatDate(datePlanted)}</Text>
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

                    <Button
                        mode="contained"
                        onPress={handleSave}
                        style={styles.saveButton}
                        contentStyle={styles.saveButtonContent}
                        labelStyle={styles.saveButtonLabel}
                    >
                        Save Tree
                    </Button>
                </View>
            </View>
        </Modal>
    );
}

const iconColors = {
    muted: '#8A8578',
};

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(20, 24, 20, 0.45)',
    },
    backdropTouchable: {
        flex: 1,
    },
    sheet: {
        backgroundColor: '#FBF8F2',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 28,
    },
    dragHandle: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#DDD6C4',
        marginBottom: 14,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        color: '#2E2B26',
    },
    closeButton: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#EFE9DA',
        alignItems: 'center',
        justifyContent: 'center',
    },
    divider: {
        height: 1,
        backgroundColor: '#EAE3D4',
        marginBottom: 16,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        color: '#2E2B26',
        marginBottom: 8,
    },
    labelOptional: {
        fontSize: 13,
        fontWeight: '400',
        color: '#A39D8C',
    },
    typeRow: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 18,
    },
    typeButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    typeButtonArabicaSelected: {
        backgroundColor: '#3C5A45',
    },
    typeButtonRobustaSelected: {
        backgroundColor: '#B5651D',
    },
    typeButtonUnselected: {
        backgroundColor: '#EFE9DA',
    },
    typeLabelSelected: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: 14,
    },
    typeLabelUnselected: {
        color: '#6B6558',
        fontWeight: '600',
        fontSize: 14,
    },
    input: {
        backgroundColor: '#FBF8F2',
        marginBottom: 16,
    },
    inputOutline: {
        borderColor: '#DDD6C4',
        borderRadius: 12,
    },
    coordBox: {
        backgroundColor: '#EFE9DA',
        borderRadius: 12,
        paddingVertical: 14,
        paddingHorizontal: 14,
        marginBottom: 16,
    },
    coordText: {
        fontFamily: 'monospace',
        fontSize: 14,
        fontWeight: '600',
        color: '#4C7A57',
    },
    dateBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#EFE9DA',
        borderRadius: 12,
        paddingVertical: 14,
        paddingHorizontal: 14,
        marginBottom: 22,
    },
    dateText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#2E2B26',
    },
    saveButton: {
        borderRadius: 26,
        backgroundColor: '#7A3B36',
    },
    saveButtonContent: {
        paddingVertical: 6,
    },
    saveButtonLabel: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '700',
    },
});