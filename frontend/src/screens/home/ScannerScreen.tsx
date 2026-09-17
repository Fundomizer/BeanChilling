import { useState } from 'react';
import { ActivityIndicator, Image, Text, View } from 'react-native';
import { Button } from 'react-native-paper';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import ScreenHeader from '../../components/common/ScreenHeader';
import { COLORS } from '../../styles/theme';
import { scannerScreenStyles } from '../../styles/home/scannerScreenStyle';
import { useLeafScanner } from '../../hooks/useLeafScanner';

/**
 * Take or pick a leaf photo, upload it to POST /api/leaf-classifications,
 * and show the prediction. The checkpoint behind that endpoint is an early
 * pilot (see its `notes`/`validated` fields) -- this screen always surfaces
 * that disclaimer rather than presenting a variety guess as settled fact.
 */
export default function ScannerScreen() {
    const [photoUri, setPhotoUri] = useState<string | null>(null);
    const { scan, reset, submitting, error, result } = useLeafScanner();

    async function pickPhoto(fromCamera: boolean) {
        const response = fromCamera
            ? await launchCamera({ mediaType: 'photo', quality: 0.8 })
            : await launchImageLibrary({ mediaType: 'photo', quality: 0.8 });

        const uri = response.assets?.[0]?.uri;
        if (!uri) return;

        setPhotoUri(uri);
        reset();
        scan(uri);
    }

    function scanAnother() {
        setPhotoUri(null);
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

                        {result && (
                            <View style={scannerScreenStyles.resultCard}>
                                <Text style={scannerScreenStyles.resultVariety}>
                                    {result.variety === 'arabica' ? 'Arabica' : 'Robusta'}
                                </Text>
                                <Text style={scannerScreenStyles.caption}>
                                    {Math.round(result.confidence * 100)}% confidence
                                </Text>
                                {!result.validated && (
                                    <Text style={scannerScreenStyles.disclaimerText}>
                                        This model is an early pilot and is not yet validated for
                                        reliable real-world use.{result.notes ? ` ${result.notes}` : ''}
                                    </Text>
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
