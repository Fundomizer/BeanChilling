import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Text, View } from 'react-native';
import { Button } from 'react-native-paper';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ScreenHeader from '../../components/common/ScreenHeader';
import { PHOTO_PICKER_OPTIONS } from '../../services/photos/photoStorage';
import { COLORS } from '../../styles/theme';
import { scannerScreenStyles } from '../../styles/home/scannerScreenStyle';
import { useLeafScanner } from '../../hooks/useLeafScanner';
import { LeafClassification } from '../../types/ScannerTypes';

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
 * "Confirming" only records the corrected variety locally for now -- there
 * is no tree profile yet to save it to (Farm/Tree CRUD isn't built), so
 * this intentionally stops short of the full "Build tree profile" flow the
 * thesis describes (GPS pin + tree photo + leaf photo together) rather than
 * silently pretending that flow exists.
 */
export default function ScannerScreen() {
    const [photoUri, setPhotoUri] = useState<string | null>(null);
    const [selectedVariety, setSelectedVariety] = useState<LeafClassification['variety'] | null>(null);
    const [confirmed, setConfirmed] = useState(false);
    const { scan, reset, submitting, error, result } = useLeafScanner();

    useEffect(() => {
        if (result) setSelectedVariety(result.variety);
    }, [result]);

    async function pickPhoto(fromCamera: boolean) {
        const response = fromCamera
            ? await launchCamera(PHOTO_PICKER_OPTIONS)
            : await launchImageLibrary(PHOTO_PICKER_OPTIONS);

        const uri = response.assets?.[0]?.uri;
        if (!uri) return;

        setPhotoUri(uri);
        reset();
        setSelectedVariety(null);
        setConfirmed(false);
        scan(uri);
    }

    function scanAnother() {
        setPhotoUri(null);
        setSelectedVariety(null);
        setConfirmed(false);
        reset();
    }

    return (
        <View style={scannerScreenStyles.root}>
            <ScreenHeader title="Scanner" left="none" />

            <View style={scannerScreenStyles.body}>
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
                                    <Text style={scannerScreenStyles.disclaimerText}>
                                        This model is an early pilot and is not yet validated for
                                        reliable real-world use.{result.notes ? ` ${result.notes}` : ''}
                                    </Text>
                                )}

                                {confirmed ? (
                                    <Text style={scannerScreenStyles.caption}>
                                        Recorded as {selectedVariety === 'arabica' ? 'Arabica' : 'Robusta'}.
                                        Not yet saved to a tree profile -- that flow isn't built yet.
                                    </Text>
                                ) : (
                                    <Button mode="contained" onPress={() => setConfirmed(true)}>
                                        Confirm
                                    </Button>
                                )}
                            </View>
                        )}

                        <Button mode="text" onPress={scanAnother}>
                            Scan another leaf
                        </Button>
                    </>
                )}
            </View>
        </View>
    );
}
