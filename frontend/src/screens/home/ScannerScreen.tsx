import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, ScrollViewInstance, Text, View } from 'react-native';
import { Button } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ScreenHeader from '../../components/common/ScreenHeader';
import { COLORS } from '../../styles/theme';
import { scannerScreenStyles } from '../../styles/home/scannerScreenStyle';
import { useLeafScanner } from '../../hooks/useLeafScanner';
import { choosePhoto, takePhoto } from '../../services/photos/capturePhoto';
import { NOT_A_LEAF_WARNING } from '../../services/photos/foliageCheck';
import { LeafClassification } from '../../types/ScannerTypes';
import { HomeTabParams } from '../../types/navigationTypes';

const VARIETIES: LeafClassification['variety'][] = ['arabica', 'robusta'];

/**
 * Take or pick a leaf photo, upload it to POST /api/leaf-classifications,
 * and show the prediction. Per the thesis's own design (Figure 14: "the
 * system suggests a coffee bean type... and the farmer confirms it or
 * selects the correct one before saving"), the model's output is always a
 * suggestion the user confirms or overrides, never an unchecked answer --
 * so this screen always leaves the variety selectable, defaulted to the
 * model's guess, rather than only displaying it.
 *
 * "Confirming" doesn't save anything: this tab is a quick way to check a
 * leaf, and a tree's variety is recorded by adding the tree from a farm's map
 * (Figure 14: tree photo, then leaf photo, then confirm). After confirming the
 * screen says so and offers the two obvious next steps -- scan another leaf,
 * or leave -- instead of ending on a message with nothing to press.
 *
 * The content scrolls: on a shorter phone the result card is taller than the
 * screen, and with a fixed layout the buttons under it were pushed off the
 * bottom where nobody could reach them.
 */
export default function ScannerScreen() {
    const navigation = useNavigation<BottomTabNavigationProp<HomeTabParams, 'Scanner'>>();
    // The model's technical notes are for the adviser, not the farmer, so they
    // sit behind a toggle instead of filling the result card
    const [showModelDetails, setShowModelDetails] = useState(false);
    const scrollRef = useRef<ScrollViewInstance>(null);
    const [photoUri, setPhotoUri] = useState<string | null>(null);
    const [selectedVariety, setSelectedVariety] = useState<LeafClassification['variety'] | null>(null);
    const [confirmed, setConfirmed] = useState(false);
    // Why the camera or gallery didn't open, shown before there is a photo to scan
    const [photoError, setPhotoError] = useState<string | null>(null);
    const { scan, reset, submitting, error, result } = useLeafScanner();

    useEffect(() => {
        if (result) setSelectedVariety(result.variety);
    }, [result]);

    async function pickPhoto(fromCamera: boolean) {
        const photo = fromCamera ? await takePhoto() : await choosePhoto();
        if (photo.status === 'failed') {
            setPhotoError(photo.reason);
            return;
        }
        if (photo.status !== 'taken') return;

        setPhotoError(null);
        setPhotoUri(photo.uri);
        reset();
        setSelectedVariety(null);
        setConfirmed(false);
        scan(photo.uri);
    }

    function scanAnother() {
        setPhotoUri(null);
        setSelectedVariety(null);
        setConfirmed(false);
        setPhotoError(null);
        setShowModelDetails(false);
        reset();
    }

    function done() {
        scanAnother();
        navigation.navigate('Home');
    }

    return (
        <View style={scannerScreenStyles.root}>
            <ScreenHeader title="Scanner" left="none" />

            <ScrollView
                ref={scrollRef}
                contentContainerStyle={scannerScreenStyles.body}
                keyboardShouldPersistTaps="handled"
                // Confirming swaps a button for a message and adds the two next-step
                // buttons; on a short screen those land below the fold, so bring
                // them into view rather than leaving the user to find them
                onContentSizeChange={() => {
                    if (confirmed) scrollRef.current?.scrollToEnd({ animated: true });
                }}
            >
                {!photoUri && (
                    <>
                        <MaterialDesignIcons
                            name={'line-scan' as never}
                            size={64}
                            color={COLORS.mutedText}
                        />
                        <Text style={scannerScreenStyles.title}>Scan a coffee leaf</Text>
                        <Text style={scannerScreenStyles.caption}>
                            Take a photo or choose one from your gallery to check its variety.
                        </Text>
                        <Button mode="contained" onPress={() => pickPhoto(true)}>
                            Take Photo
                        </Button>
                        <Button mode="outlined" onPress={() => pickPhoto(false)}>
                            Choose from Gallery
                        </Button>

                        {photoError && <Text style={scannerScreenStyles.errorText}>{photoError}</Text>}
                    </>
                )}

                {photoUri && (
                    <>
                        <Image source={{ uri: photoUri }} style={scannerScreenStyles.preview} />

                        {submitting && (
                            <>
                                <ActivityIndicator color={COLORS.brandText} />
                                <Text style={scannerScreenStyles.caption}>Classifying...</Text>
                            </>
                        )}

                        {error && <Text style={scannerScreenStyles.errorText}>{error}</Text>}

                        {result && selectedVariety && (
                            <View style={scannerScreenStyles.resultCard}>
                                <Text style={scannerScreenStyles.caption}>
                                    Suggested: {result.variety === 'arabica' ? 'Arabica' : 'Robusta'}
                                    {' '}({Math.round(result.confidence * 100)}% confidence)
                                </Text>
                                {result.plausible_leaf === false && (
                                    <Text style={scannerScreenStyles.errorText}>{NOT_A_LEAF_WARNING}</Text>
                                )}

                                <View style={scannerScreenStyles.varietyChoiceRow}>
                                    {VARIETIES.map((variety) => (
                                        <Button
                                            key={variety}
                                            mode={selectedVariety === variety ? 'contained' : 'outlined'}
                                            disabled={confirmed}
                                            onPress={() => setSelectedVariety(variety)}
                                        >
                                            {variety === 'arabica' ? 'Arabica' : 'Robusta'}
                                        </Button>
                                    ))}
                                </View>

                                {!result.validated && (
                                    <>
                                        <Text style={scannerScreenStyles.disclaimerText}>
                                            This is an early pilot model and can be wrong. Please check
                                            the suggestion yourself.
                                        </Text>
                                        {result.notes ? (
                                            <>
                                                <Button mode="text" compact onPress={() => setShowModelDetails((shown) => !shown)}>
                                                    {showModelDetails ? 'Hide model details' : 'About this model'}
                                                </Button>
                                                {showModelDetails && (
                                                    <Text style={scannerScreenStyles.modelDetails}>{result.notes}</Text>
                                                )}
                                            </>
                                        ) : null}
                                    </>
                                )}

                                {confirmed ? (
                                    <Text style={scannerScreenStyles.caption}>
                                        Confirmed as {selectedVariety === 'arabica' ? 'Arabica' : 'Robusta'}.
                                        This check isn't saved anywhere -- to record a tree's variety, add the
                                        tree from a farm's map.
                                    </Text>
                                ) : (
                                    <Button mode="contained" onPress={() => setConfirmed(true)}>
                                        Confirm
                                    </Button>
                                )}
                            </View>
                        )}

                        {/* After confirming there are two clear ways forward; before it,
                            starting over stays a quiet option */}
                        {confirmed ? (
                            <View style={scannerScreenStyles.nextSteps}>
                                <Button mode="contained" onPress={scanAnother}>
                                    Scan another leaf
                                </Button>
                                <Button mode="outlined" onPress={done}>
                                    Done
                                </Button>
                            </View>
                        ) : (
                            <Button mode="text" onPress={scanAnother}>
                                Scan another leaf
                            </Button>
                        )}
                    </>
                )}
            </ScrollView>
        </View>
    );
}
